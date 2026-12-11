"""End-to-end Supabase worker orchestrating AI educational video generation."""

import asyncio
from datetime import datetime, timezone
from pathlib import Path
import socket
import tempfile
from typing import Any

from supabase import Client, create_client

from unikate_worker.config import WorkerConfig
from unikate_worker.lesson_generator import generate_structured_lesson
from unikate_worker.pdf_extractor import extract_pdf_text
from unikate_worker.slide_renderer import capture_slides_png
from unikate_worker.tts_engine import EdgeTTSProvider, TTSProvider
from unikate_worker.video_composer import compose_mp4_video


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def update_stage(
    sb: Client,
    request_id: str,
    *,
    status: str,
    progress_percent: int,
    message: str,
    error_message: str | None = None,
    completed: bool = False,
) -> None:
    patch: dict[str, Any] = {
        "status": status,
        "progress_percent": progress_percent,
        "current_stage_message": message,
    }
    if error_message is not None:
        patch["error_message"] = error_message[:1000]
    if completed:
        patch["completed_at"] = _utc_now_iso()

    sb.table("learning_generation_requests").update(patch).eq("id", request_id).execute()


def claim_next_queued_request(sb: Client, worker_id: str) -> dict[str, Any] | None:
    """Fetch the oldest queued request and claim it conditionally."""
    res = (
        sb.table("learning_generation_requests")
        .select("*")
        .eq("status", "queued")
        .order("created_at", desc=False)
        .limit(1)
        .execute()
    )
    rows = res.data or []
    if not rows:
        return None

    candidate = rows[0]
    req_id = candidate["id"]
    claim_res = (
        sb.table("learning_generation_requests")
        .update(
            {
                "status": "extracting_content",
                "progress_percent": 10,
                "current_stage_message": "Claimed by video worker; preparing source content...",
                "claimed_by": worker_id,
                "claimed_at": _utc_now_iso(),
            }
        )
        .eq("id", req_id)
        .eq("status", "queued")
        .execute()
    )
    claimed_rows = claim_res.data or []
    return claimed_rows[0] if claimed_rows else None


async def process_learning_request(
    sb: Client,
    cfg: WorkerConfig,
    req: dict[str, Any],
    tts_provider: TTSProvider | None = None,
) -> None:
    """Run the full PDF/topic -> Gemini -> Edge-TTS -> Playwright -> FFmpeg -> Supabase pipeline."""
    request_id = str(req["id"])
    student_id = str(req["student_id"])
    tts = tts_provider or EdgeTTSProvider()

    with tempfile.TemporaryDirectory(prefix=f"unikate_{request_id[:8]}_") as tmp_root:
        work_dir = Path(tmp_root)
        pdf_text: str | None = None

        try:
            # Stage 1: Extract educational content (if PDF)
            if req.get("source_type") == "pdf" and req.get("source_storage_path"):
                bucket = str(req.get("source_storage_bucket") or "learning-inputs")
                storage_path = str(req["source_storage_path"])
                update_stage(
                    sb,
                    request_id,
                    status="extracting_content",
                    progress_percent=15,
                    message="Extracting text and page references from uploaded PDF...",
                )
                pdf_bytes = sb.storage.from_(bucket).download(storage_path)
                local_pdf = work_dir / "source.pdf"
                local_pdf.write_bytes(pdf_bytes)
                extracted = extract_pdf_text(local_pdf)
                pdf_text = extracted.text

            # Stage 2: Generate structured lesson script & storyboard via Gemini
            update_stage(
                sb,
                request_id,
                status="generating_script",
                progress_percent=30,
                message="Analyzing content and generating structured lesson script...",
            )
            lesson = generate_structured_lesson(
                api_key=cfg.gemini_api_key,
                topic_prompt=str(req["topic_prompt"]),
                explanation_level=str(req.get("explanation_level") or "intermediate"),
                language=str(req.get("language") or "en"),
                target_duration_seconds=int(req.get("target_duration_seconds") or 180),
                pdf_text=pdf_text,
            )

            update_stage(
                sb,
                request_id,
                status="creating_storyboard",
                progress_percent=42,
                message=f"Validated storyboard with {len(lesson.scenes)} educational scenes.",
            )

            # Stage 3: Synthesize per-scene narration audio
            update_stage(
                sb,
                request_id,
                status="generating_narration",
                progress_percent=55,
                message="Generating natural narration audio for each scene...",
            )
            audio_dir = work_dir / "audio"
            voice = str(req.get("voice_id") or "en-US-AriaNeural")
            audio_paths: list[Path] = []
            for idx, scene in enumerate(lesson.scenes, start=1):
                audio_file = audio_dir / f"scene_{idx:02d}.mp3"
                await tts.synthesize_to_file(scene.narration_script, voice, audio_file)
                audio_paths.append(audio_file)

            # Stage 4: Render controlled HTML/CSS slides via Playwright Chromium
            update_stage(
                sb,
                request_id,
                status="rendering_slides",
                progress_percent=70,
                message="Rendering visual educational slides with headless Chromium...",
            )
            slides_dir = work_dir / "slides"
            slide_paths = await capture_slides_png(
                lesson_title=lesson.title,
                scenes=lesson.scenes,
                output_dir=slides_dir,
            )

            # Stage 5: Compose MP4 video, thumbnail, and VTT subtitles via FFmpeg/FFprobe
            update_stage(
                sb,
                request_id,
                status="composing_video",
                progress_percent=82,
                message="Synchronizing slides and narration into MP4 video...",
            )
            composed = compose_mp4_video(
                slide_paths=slide_paths,
                audio_paths=audio_paths,
                scenes=lesson.scenes,
                work_dir=work_dir / "compose",
                ffmpeg_bin=cfg.ffmpeg_bin,
                ffprobe_bin=cfg.ffprobe_bin,
            )

            # Stage 6: Upload generated media assets to private Supabase Storage
            update_stage(
                sb,
                request_id,
                status="uploading_video",
                progress_percent=92,
                message="Uploading educational video, thumbnail, and captions...",
            )
            video_storage_path = f"{student_id}/{request_id}/lesson.mp4"
            thumb_storage_path = f"{student_id}/{request_id}/thumbnail.png"
            sub_storage_path = f"{student_id}/{request_id}/subtitles.vtt"

            sb.storage.from_("learning-videos").upload(
                video_storage_path,
                composed.video_path.read_bytes(),
                {"content-type": "video/mp4", "upsert": "true"},
            )
            sb.storage.from_("learning-thumbnails").upload(
                thumb_storage_path,
                composed.thumbnail_path.read_bytes(),
                {"content-type": "image/png", "upsert": "true"},
            )
            sb.storage.from_("learning-subtitles").upload(
                sub_storage_path,
                composed.subtitle_path.read_bytes(),
                {"content-type": "text/vtt", "upsert": "true"},
            )

            # Stage 7: Persist generated video & quiz metadata (answer keys in server-only table)
            video_insert = (
                sb.table("generated_videos")
                .insert(
                    {
                        "request_id": request_id,
                        "student_id": student_id,
                        "title": lesson.title,
                        "topic": lesson.topic,
                        "summary": lesson.summary,
                        "learning_objectives": lesson.learning_objectives,
                        "key_concepts": lesson.key_concepts,
                        "storyboard_json": [s.model_dump() for s in lesson.scenes],
                        "duration_seconds": composed.duration_seconds,
                        "video_bucket": "learning-videos",
                        "video_path": video_storage_path,
                        "thumbnail_bucket": "learning-thumbnails",
                        "thumbnail_path": thumb_storage_path,
                        "subtitle_bucket": "learning-subtitles",
                        "subtitle_path": sub_storage_path,
                    }
                )
                .execute()
            )
            video_row = video_insert.data[0]
            video_id = video_row["id"]

            quiz_insert = (
                sb.table("quizzes")
                .insert(
                    {
                        "video_id": video_id,
                        "student_id": student_id,
                        "title": f"Knowledge Check: {lesson.title}",
                        "question_count": len(lesson.quiz_questions),
                    }
                )
                .execute()
            )
            quiz_id = quiz_insert.data[0]["id"]

            for order_idx, q in enumerate(lesson.quiz_questions, start=1):
                q_insert = (
                    sb.table("quiz_questions")
                    .insert(
                        {
                            "quiz_id": quiz_id,
                            "question_order": order_idx,
                            "prompt": q.prompt,
                            "options": q.options,
                        }
                    )
                    .execute()
                )
                question_id = q_insert.data[0]["id"]
                sb.table("quiz_question_answers").insert(
                    {
                        "question_id": question_id,
                        "correct_option_index": q.correct_option_index,
                        "explanation": q.explanation,
                    }
                ).execute()

            update_stage(
                sb,
                request_id,
                status="completed",
                progress_percent=100,
                message="Educational video and quiz are ready.",
                completed=True,
            )

            sb.table("notifications").insert(
                {
                    "user_id": student_id,
                    "type": "video_generation_completed",
                    "title": f"AI Video Ready: {lesson.title}",
                    "body": "Your personalized educational video and knowledge-check quiz are ready to watch.",
                    "action_url": "/student/learning",
                }
            ).execute()

        except Exception as exc:  # noqa: BLE001
            update_stage(
                sb,
                request_id,
                status="failed",
                progress_percent=0,
                message="Video generation failed.",
                error_message=str(exc),
                completed=True,
            )
            sb.table("notifications").insert(
                {
                    "user_id": student_id,
                    "type": "video_generation_failed",
                    "title": "AI Video Generation Failed",
                    "body": f"Could not generate video for '{req.get('topic_prompt', '')}': {str(exc)[:180]}",
                    "action_url": "/student/learning",
                }
            ).execute()


async def run_worker_loop(cfg: WorkerConfig, run_once: bool = False) -> None:
    """Poll Supabase for queued generation jobs and process them sequentially."""
    sb = create_client(cfg.supabase_url, cfg.supabase_service_role_key)
    worker_id = f"{socket.gethostname()}"

    while True:
        try:
            claimed = claim_next_queued_request(sb, worker_id)
        except Exception as exc:  # noqa: BLE001
            print(f"Worker poll error (retrying in {cfg.poll_interval_seconds}s): {exc}", flush=True)
            if run_once:
                raise
            await asyncio.sleep(cfg.poll_interval_seconds)
            continue

        if claimed:
            await process_learning_request(sb, cfg, claimed)
            if run_once:
                break
        else:
            if run_once:
                break
            await asyncio.sleep(cfg.poll_interval_seconds)
