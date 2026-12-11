"""FFprobe media inspection, WebVTT subtitle generation, and FFmpeg MP4 composition."""

from dataclasses import dataclass
from pathlib import Path
import subprocess

from unikate_worker.schemas import LessonScene


@dataclass(frozen=True)
class ComposedVideoResult:
    video_path: Path
    thumbnail_path: Path
    subtitle_path: Path
    duration_seconds: int


def probe_duration_seconds(media_path: Path, ffprobe_bin: str = "ffprobe") -> float:
    """Measure media duration in seconds using FFprobe."""
    cmd = [
        ffprobe_bin,
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        str(media_path),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, check=True)
    duration = float(proc.stdout.strip())
    if duration <= 0:
        raise ValueError(f"Invalid media duration ({duration}) for {media_path}")
    return duration


def format_vtt_timestamp(seconds: float) -> str:
    """Format seconds into WebVTT HH:MM:SS.mmm timestamp."""
    total_ms = max(0, int(round(seconds * 1000)))
    hours, rem = divmod(total_ms, 3_600_000)
    minutes, rem = divmod(rem, 60_000)
    secs, ms = divmod(rem, 1000)
    return f"{hours:02d}:{minutes:02d}:{secs:02d}.{ms:03d}"


def build_webvtt_subtitles(
    scenes: list[LessonScene],
    scene_durations: list[float],
) -> str:
    """Generate synchronized WebVTT captions aligned with FFprobe audio durations."""
    if len(scenes) != len(scene_durations):
        raise ValueError("Scenes and durations counts must match.")

    lines = ["WEBVTT", ""]
    cursor = 0.0
    for idx, (scene, dur) in enumerate(zip(scenes, scene_durations), start=1):
        start_ts = format_vtt_timestamp(cursor)
        end_ts = format_vtt_timestamp(cursor + dur)
        lines.append(str(idx))
        lines.append(f"{start_ts} --> {end_ts}")
        lines.append(scene.narration_script.strip())
        lines.append("")
        cursor += dur

    return "\n".join(lines)


def compose_mp4_video(
    *,
    slide_paths: list[Path],
    audio_paths: list[Path],
    scenes: list[LessonScene],
    work_dir: Path,
    ffmpeg_bin: str = "ffmpeg",
    ffprobe_bin: str = "ffprobe",
) -> ComposedVideoResult:
    """Synchronize slide frames and narration audio into a browser-compatible MP4."""
    if not (len(slide_paths) == len(audio_paths) == len(scenes)):
        raise ValueError("Slide, audio, and scene counts must match.")

    work_dir.mkdir(parents=True, exist_ok=True)
    segment_paths: list[Path] = []
    durations: list[float] = []

    for idx, (img_path, audio_path) in enumerate(zip(slide_paths, audio_paths), start=1):
        dur = probe_duration_seconds(audio_path, ffprobe_bin=ffprobe_bin)
        durations.append(dur)
        seg_path = work_dir / f"segment_{idx:02d}.mp4"
        cmd = [
            ffmpeg_bin,
            "-y",
            "-loop",
            "1",
            "-i",
            str(img_path),
            "-i",
            str(audio_path),
            "-c:v",
            "libx264",
            "-tune",
            "stillimage",
            "-r",
            "24",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-b:a",
            "128k",
            "-t",
            f"{dur:.3f}",
            "-movflags",
            "+faststart",
            str(seg_path),
        ]
        subprocess.run(cmd, capture_output=True, text=True, check=True)
        segment_paths.append(seg_path)

    concat_list = work_dir / "concat.txt"
    concat_list.write_text(
        "\n".join(f"file '{seg.resolve().as_posix()}'" for seg in segment_paths),
        encoding="utf-8",
    )

    final_video = work_dir / "lesson.mp4"
    concat_cmd = [
        ffmpeg_bin,
        "-y",
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        str(concat_list),
        "-c",
        "copy",
        "-movflags",
        "+faststart",
        str(final_video),
    ]
    subprocess.run(concat_cmd, capture_output=True, text=True, check=True)

    # Validate final MP4 duration via FFprobe
    total_duration = probe_duration_seconds(final_video, ffprobe_bin=ffprobe_bin)

    thumbnail_path = work_dir / "thumbnail.png"
    thumb_cmd = [
        ffmpeg_bin,
        "-y",
        "-i",
        str(slide_paths[0]),
        "-vf",
        "scale=640:360",
        str(thumbnail_path),
    ]
    subprocess.run(thumb_cmd, capture_output=True, text=True, check=True)

    subtitle_path = work_dir / "subtitles.vtt"
    subtitle_path.write_text(
        build_webvtt_subtitles(scenes, durations),
        encoding="utf-8",
    )

    return ComposedVideoResult(
        video_path=final_video,
        thumbnail_path=thumbnail_path,
        subtitle_path=subtitle_path,
        duration_seconds=max(1, round(total_duration)),
    )
