"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  Download,
  FileUp,
  HelpCircle,
  Loader2,
  Play,
  PlayCircle,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { formatChapterTimestamp } from "@/lib/learning/chapters";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  GeneratedVideoView,
  StudentLearningBundle,
} from "@/lib/data/student-learning";
import {
  ALLOWED_NARRATION_VOICES,
  LEARNING_STAGE_LABELS,
} from "@/lib/validation/learning";
import type { LearningGenerationRequestRow } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label, Progress, Textarea } from "@/components/ui/form-primitives";
import { EmptyState, PageHeader } from "@/components/ui/dashboard-primitives";

interface QuizSubmissionBreakdownItem {
  question_id: string;
  selected_option_index: number;
  correct_option_index: number;
  is_correct: boolean;
  explanation: string;
}

interface QuizGradeResult {
  attempt_id: string;
  quiz_id: string;
  score_percent: number;
  correct_count: number;
  total_questions: number;
  breakdown: QuizSubmissionBreakdownItem[];
}

export function AiLearningStudio({
  studentId,
  initialBundle,
  initialSkill,
  initialJobId,
}: {
  studentId: string;
  initialBundle: StudentLearningBundle;
  initialSkill?: string;
  initialJobId?: string;
}) {
  const [requests, setRequests] = useState<LearningGenerationRequestRow[]>(
    initialBundle.requests
  );
  const [videos, setVideos] = useState<GeneratedVideoView[]>(initialBundle.videos);

  // Generator form state
  const [sourceType, setSourceType] = useState<"topic" | "pdf">("topic");
  const [topicPrompt, setTopicPrompt] = useState(
    initialSkill
      ? `Explain ${initialSkill} fundamentals with practical examples`
      : ""
  );
  const [explanationLevel, setExplanationLevel] = useState("intermediate");
  const [language, setLanguage] = useState("en");
  const [duration, setDuration] = useState("180");
  const [voiceId, setVoiceId] = useState("en-US-AriaNeural");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [selectedVaultDocId, setSelectedVaultDocId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Player & Quiz modal state
  const [playerState, setPlayerState] = useState<{
    video: GeneratedVideoView;
    videoUrl: string;
    subtitleUrl: string | null;
  } | null>(null);
  const [quizVideo, setQuizVideo] = useState<GeneratedVideoView | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<QuizGradeResult | null>(null);
  const [gradingQuiz, setGradingQuiz] = useState(false);
  const [busyVideoId, setBusyVideoId] = useState<string | null>(null);
  const [copiedCodeKey, setCopiedCodeKey] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  function seekVideoTo(seconds: number) {
    if (!videoRef.current) return;
    videoRef.current.currentTime = seconds;
    void videoRef.current.play().catch(() => {});
  }

  async function handleCopySnippet(key: string, snippet: string) {
    if (typeof navigator === "undefined" || !navigator.clipboard) return;
    await navigator.clipboard.writeText(snippet).catch(() => {});
    setCopiedCodeKey(key);
    setTimeout(() => setCopiedCodeKey((cur) => (cur === key ? null : cur)), 2000);
  }

  const hasActiveRequests = useMemo(
    () => requests.some((r) => r.status !== "completed" && r.status !== "failed"),
    [requests]
  );

  async function refreshBundle() {
    const res = await fetch("/api/learning/requests");
    if (!res.ok) return;
    const json = (await res.json()) as StudentLearningBundle;
    setRequests(json.requests);
    setVideos(json.videos);
  }

  // Real-time subscription + active-job refresh (reflects real Python worker stages)
  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      .channel(`learning-req-${studentId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "learning_generation_requests",
          filter: `student_id=eq.${studentId}`,
        },
        () => {
          void refreshBundle();
        }
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          // Polling interval below handles active status updates if WebSocket is unavailable
          void supabase.removeChannel(channel);
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [studentId]);

  useEffect(() => {
    if (!hasActiveRequests) return;
    const timer = setInterval(() => {
      void refreshBundle();
    }, 5000);
    return () => clearInterval(timer);
  }, [hasActiveRequests]);

  async function handleGenerateSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const fd = new FormData();
      fd.append("sourceType", sourceType);
      fd.append("topicPrompt", topicPrompt);
      fd.append("explanationLevel", explanationLevel);
      fd.append("language", language);
      fd.append("targetDurationSeconds", duration);
      fd.append("voiceId", voiceId);
      if (initialSkill) fd.append("linkedSkill", initialSkill);
      if (initialJobId) fd.append("linkedJobId", initialJobId);
      if (sourceType === "pdf") {
        if (pdfFile) fd.append("pdfFile", pdfFile);
        if (selectedVaultDocId) fd.append("sourceDocumentId", selectedVaultDocId);
      }

      const res = await fetch("/api/learning/requests", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as {
        request?: LearningGenerationRequestRow;
        error?: string;
      };

      if (!res.ok || !json.request) {
        setFeedback({
          ok: false,
          msg: json.error ?? "Could not queue video generation.",
        });
      } else {
        setFeedback({
          ok: true,
          msg: "Generation request queued! The video worker will pick it up and stream live progress shortly.",
        });
        setPdfFile(null);
        await refreshBundle();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function openVideoPlayer(video: GeneratedVideoView) {
    setBusyVideoId(video.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/learning/videos/${video.id}/signed-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ download: false }),
      });
      const json = (await res.json()) as {
        videoUrl?: string;
        subtitleUrl?: string | null;
        error?: string;
      };
      if (!res.ok || !json.videoUrl) {
        setFeedback({ ok: false, msg: json.error ?? "Unable to load video stream." });
        return;
      }
      setPlayerState({
        video,
        videoUrl: json.videoUrl,
        subtitleUrl: json.subtitleUrl ?? null,
      });
    } finally {
      setBusyVideoId(null);
    }
  }

  async function handleDownloadVideo(video: GeneratedVideoView) {
    setBusyVideoId(video.id);
    try {
      const res = await fetch(`/api/learning/videos/${video.id}/signed-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ download: true }),
      });
      const json = (await res.json()) as { videoUrl?: string; error?: string };
      if (res.ok && json.videoUrl) {
        window.open(json.videoUrl, "_blank", "noopener,noreferrer");
      } else {
        setFeedback({ ok: false, msg: json.error ?? "Download failed." });
      }
    } finally {
      setBusyVideoId(null);
    }
  }

  async function handleDeleteVideo(videoId: string) {
    setBusyVideoId(videoId);
    try {
      const res = await fetch(`/api/learning/videos/${videoId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setVideos((prev) => prev.filter((v) => v.id !== videoId));
        setFeedback({ ok: true, msg: "Lesson removed from your learning library." });
      }
    } finally {
      setBusyVideoId(null);
    }
  }

  function openQuizModal(video: GeneratedVideoView) {
    setQuizVideo(video);
    setQuizAnswers({});
    setQuizResult(null);
  }

  async function handleSubmitQuiz(e: React.FormEvent) {
    e.preventDefault();
    if (!quizVideo?.quiz) return;

    const answersPayload = quizVideo.quiz.questions.map((q) => ({
      question_id: q.id,
      selected_option_index: quizAnswers[q.id] ?? -1,
    }));

    if (answersPayload.some((a) => a.selected_option_index < 0)) {
      setFeedback({ ok: false, msg: "Answer every question before submitting." });
      return;
    }

    setGradingQuiz(true);
    try {
      const res = await fetch(
        `/api/learning/quizzes/${quizVideo.quiz.id}/submit`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers: answersPayload }),
        }
      );
      const json = (await res.json()) as {
        result?: QuizGradeResult;
        error?: string;
      };
      if (!res.ok || !json.result) {
        setFeedback({ ok: false, msg: json.error ?? "Quiz grading failed." });
      } else {
        setQuizResult(json.result);
        await refreshBundle();
      }
    } finally {
      setGradingQuiz(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Learning Studio"
        description="Convert academic PDFs or topic prompts into structured, narrated MP4 lessons with knowledge-check quizzes."
      />

      {initialSkill ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-blue-200 bg-[#EFF6FF] px-4 py-3 text-sm text-[#0F172A]">
          <Sparkles className="h-4 w-4 shrink-0 text-[#2563EB]" />
          <span>
            Bridging skill gap for <strong>{initialSkill}</strong>. Generate a personalized lesson and quiz below!
          </span>
        </div>
      ) : null}

      {feedback ? (
        <div
          role={feedback.ok ? "status" : "alert"}
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.msg}
        </div>
      ) : null}

      {/* Generation Studio Card */}
      <Card className="overflow-hidden border-violet-200/80">
        <div className="h-1 bg-gradient-to-r from-[#7C3AED] via-[#4F46E5] to-[#2563EB]" />
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
              <Sparkles className="h-4 w-4" />
            </span>
            Generate Educational Video
          </CardTitle>
          <CardDescription>
            Pipeline: PyMuPDF extraction &rarr; Gemini structured script &rarr; Edge-TTS narration &rarr; Playwright slide rendering &rarr; FFmpeg MP4 composition.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleGenerateSubmit} className="space-y-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSourceType("topic")}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                  sourceType === "topic"
                    ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm"
                    : "border border-violet-100 bg-white text-slate-700 hover:bg-violet-50/50"
                }`}
              >
                Topic / Concept Prompt
              </button>
              <button
                type="button"
                onClick={() => setSourceType("pdf")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                  sourceType === "pdf"
                    ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm"
                    : "border border-violet-100 bg-white text-slate-700 hover:bg-violet-50/50"
                }`}
              >
                <FileUp className="h-4 w-4" />
                Academic PDF
              </button>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="topicPrompt">
                {sourceType === "pdf"
                  ? "What should the lesson focus on from this PDF?"
                  : "Topic or concept prompt"}
              </Label>
              <Textarea
                id="topicPrompt"
                required
                value={topicPrompt}
                onChange={(e) => setTopicPrompt(e.target.value)}
                placeholder="e.g., Explain Bubble Sort with a step-by-step array trace, or Explain Database Normalization (1NF to 3NF)"
              />
            </div>

            {sourceType === "pdf" ? (
              <div className="grid gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="pdfUpload">Upload new PDF (max 30 MB)</Label>
                  <input
                    id="pdfUpload"
                    type="file"
                    accept="application/pdf"
                    onChange={(e) => {
                      setPdfFile(e.target.files?.[0] ?? null);
                      if (e.target.files?.[0]) setSelectedVaultDocId("");
                    }}
                    className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border file:border-[#E2E8F0] file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-semibold"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="vaultPdf">Or pick an Academic Vault PDF</Label>
                  <select
                    id="vaultPdf"
                    value={selectedVaultDocId}
                    onChange={(e) => {
                      setSelectedVaultDocId(e.target.value);
                      if (e.target.value) setPdfFile(null);
                    }}
                    className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                  >
                    <option value="">Select vault PDF...</option>
                    {initialBundle.vaultPdfs.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.title} ({d.file_name})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5">
                <Label htmlFor="explanationLevel">Explanation level</Label>
                <select
                  id="explanationLevel"
                  value={explanationLevel}
                  onChange={(e) => setExplanationLevel(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="language">Language</Label>
                <select
                  id="language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                >
                  <option value="en">English</option>
                  <option value="en-IN">English (India)</option>
                  <option value="hi">Hindi</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="duration">Approx. duration</Label>
                <select
                  id="duration"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                >
                  <option value="120">~2 minutes</option>
                  <option value="180">~3 minutes</option>
                  <option value="300">~5 minutes</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="voiceId">Narration voice</Label>
                <select
                  id="voiceId"
                  value={voiceId}
                  onChange={(e) => setVoiceId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                >
                  {ALLOWED_NARRATION_VOICES.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-slate-500">
                Disclaimer: AI-generated educational content may contain inaccuracies. Quiz completions record learning evidence only.
              </p>
              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Queueing...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate Video Lesson
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Active & Recent Generation Requests */}
      {requests.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Generation Queue &amp; Real-Time Progress</CardTitle>
            <CardDescription>
              Status reflects actual Python worker processing stages in Supabase.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {requests.slice(0, 6).map((req) => (
              <div
                key={req.id}
                className="space-y-2 rounded-xl border border-[#E2E8F0] p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">
                      {req.topic_prompt}
                    </p>
                    <p className="text-xs text-slate-500">
                      {req.current_stage_message ?? LEARNING_STAGE_LABELS[req.status]}
                    </p>
                  </div>
                  <Badge
                    variant={
                      req.status === "completed"
                        ? "success"
                        : req.status === "failed"
                          ? "destructive"
                          : "default"
                    }
                  >
                    {LEARNING_STAGE_LABELS[req.status]} ({req.progress_percent}%)
                  </Badge>
                </div>
                <Progress value={req.progress_percent} />
                {req.error_message ? (
                  <p className="flex items-center gap-1.5 text-xs text-red-700">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {req.error_message}
                  </p>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {/* Student Learning Library */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-[#0F172A]">
          My Learning Library ({videos.length})
        </h2>

        {videos.length === 0 ? (
          <EmptyState
            icon={PlayCircle}
            title="No completed educational videos yet"
            description="Submit a topic or PDF request above and ensure the Python worker is running to compose your MP4 video."
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {videos.map((vid) => {
              const bestScore =
                vid.quiz && vid.quiz.attempts.length > 0
                  ? Math.max(...vid.quiz.attempts.map((a) => a.score_percent))
                  : null;

              return (
                <Card key={vid.id} className="flex flex-col overflow-hidden">
                  <div className="relative aspect-video bg-[#0F172A]">
                    {vid.thumbnailSignedUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={vid.thumbnailSignedUrl}
                        alt={vid.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-white/70">
                        <PlayCircle className="h-10 w-10" />
                      </div>
                    )}
                    <span className="absolute bottom-2 right-2 rounded bg-[#0F172A]/80 px-2 py-0.5 text-xs font-semibold text-white">
                      {Math.floor(vid.duration_seconds / 60)}:
                      {String(vid.duration_seconds % 60).padStart(2, "0")}
                    </span>
                  </div>

                  <CardContent className="flex flex-1 flex-col justify-between gap-4 p-4">
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-bold text-[#0F172A]">
                          {vid.title}
                        </h3>
                        {bestScore !== null ? (
                          <Badge variant="success">Quiz {bestScore}%</Badge>
                        ) : null}
                      </div>
                      <p className="text-xs text-slate-500">
                        {vid.topic} · {new Date(vid.created_at).toLocaleDateString()}
                      </p>
                      {vid.summary ? (
                        <p className="text-xs text-slate-600 line-clamp-2">
                          {vid.summary}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0]">
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyVideoId === vid.id}
                        onClick={() => openVideoPlayer(vid)}
                      >
                        <Play className="h-3.5 w-3.5" />
                        Watch
                      </Button>
                      {vid.quiz ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => openQuizModal(vid)}
                        >
                          <HelpCircle className="h-3.5 w-3.5" />
                          Quiz ({vid.quiz.question_count})
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyVideoId === vid.id}
                        onClick={() => handleDownloadVideo(vid)}
                      >
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={busyVideoId === vid.id}
                        onClick={() => handleDeleteVideo(vid.id)}
                        className="ml-auto text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Video Player Modal */}
      {playerState ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/70 p-4">
          <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#0F172A]">
                  {playerState.video.title}
                </h3>
                <p className="text-xs text-slate-500">{playerState.video.topic}</p>
              </div>
              <button
                type="button"
                onClick={() => setPlayerState(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <video
              ref={videoRef}
              controls
              autoPlay
              className="aspect-video w-full rounded-xl bg-black"
              src={playerState.videoUrl}
            >
              {playerState.subtitleUrl ? (
                <track
                  kind="subtitles"
                  src={playerState.subtitleUrl}
                  srcLang="en"
                  label="English"
                  default
                />
              ) : null}
            </video>

            {playerState.video.chapters && playerState.video.chapters.length > 0 ? (
              <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-2.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase text-[#2563EB]">
                  <Clock className="h-3.5 w-3.5" />
                  Scene Chapters (Click to Jump)
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {playerState.video.chapters.map((ch) => (
                    <button
                      key={`${ch.sceneNumber}-${ch.heading}`}
                      type="button"
                      onClick={() => seekVideoTo(ch.startSeconds)}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-left text-xs transition-colors hover:border-blue-300 hover:bg-[#EFF6FF]"
                    >
                      <span className="truncate font-medium text-[#0F172A]">
                        {ch.sceneNumber}. {ch.heading}
                      </span>
                      <Badge variant="navy" className="shrink-0">
                        {formatChapterTimestamp(ch.startSeconds)}
                      </Badge>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {playerState.video.key_concepts.length > 0 ? (
              <div className="mt-4 flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-600">Key Concepts:</span>
                {playerState.video.key_concepts.map((concept) => (
                  <Badge key={concept} variant="navy">
                    {concept}
                  </Badge>
                ))}
              </div>
            ) : null}

            {playerState.video.chapters?.some((c) => c.codeSnippet) ? (
              <div className="mt-4 space-y-2.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase text-slate-600">
                  <Code2 className="h-3.5 w-3.5 text-[#2563EB]" />
                  Code Examples from Lesson
                </p>
                {playerState.video.chapters
                  .filter((c) => Boolean(c.codeSnippet))
                  .map((c) => {
                    const copyKey = `${playerState.video.id}-scene-${c.sceneNumber}`;
                    const copied = copiedCodeKey === copyKey;
                    return (
                      <div
                        key={copyKey}
                        className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950 text-slate-100"
                      >
                        <div className="flex items-center justify-between border-b border-slate-800 px-3.5 py-2 text-xs">
                          <span className="font-medium text-slate-300">
                            Scene {c.sceneNumber}: {c.heading}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleCopySnippet(copyKey, c.codeSnippet!)}
                            className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
                          >
                            {copied ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-400" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                Copy
                              </>
                            )}
                          </button>
                        </div>
                        <pre className="overflow-x-auto p-3.5 text-xs leading-relaxed">
                          <code>{c.codeSnippet}</code>
                        </pre>
                      </div>
                    );
                  })}
              </div>
            ) : null}

            {playerState.video.learning_objectives.length > 0 ? (
              <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase text-[#2563EB]">
                  <BookOpen className="h-3.5 w-3.5" />
                  Learning Objectives
                </p>
                <ul className="list-disc space-y-1 pl-5 text-xs text-slate-700">
                  {playerState.video.learning_objectives.map((obj) => (
                    <li key={obj}>{obj}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Knowledge-Check Quiz Modal */}
      {quizVideo?.quiz ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/70 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-start justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#0F172A]">
                  {quizVideo.quiz.title}
                </h3>
                <p className="text-xs text-slate-500">
                  Answers are graded server-side; explanations appear after submission.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuizVideo(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {quizResult ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-5 w-5 text-[#10B981]" />
                    <div>
                      <p className="text-sm font-bold text-emerald-900">
                        Score: {quizResult.score_percent}% ({quizResult.correct_count} /{" "}
                        {quizResult.total_questions})
                      </p>
                      <p className="text-xs text-emerald-700">
                        Attempt saved as learning evidence.
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setQuizResult(null);
                      setQuizAnswers({});
                    }}
                  >
                    Retake
                  </Button>
                </div>

                {quizVideo.quiz.questions.map((q, idx) => {
                  const item = quizResult.breakdown.find(
                    (b) => b.question_id === q.id
                  );
                  return (
                    <div
                      key={q.id}
                      className="space-y-2 rounded-xl border border-[#E2E8F0] p-4 text-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-[#0F172A]">
                          {idx + 1}. {q.prompt}
                        </p>
                        <Badge variant={item?.is_correct ? "success" : "destructive"}>
                          {item?.is_correct ? "Correct" : "Incorrect"}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-600">
                        Your answer: {q.options[item?.selected_option_index ?? 0]} · Correct:{" "}
                        <strong>{q.options[item?.correct_option_index ?? 0]}</strong>
                      </p>
                      {item?.explanation ? (
                        <p className="rounded-lg bg-[#EFF6FF] p-2.5 text-xs text-[#1E3A8A]">
                          {item.explanation}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : (
              <form onSubmit={handleSubmitQuiz} className="space-y-5">
                {quizVideo.quiz.questions.map((q, idx) => (
                  <fieldset
                    key={q.id}
                    className="space-y-2 rounded-xl border border-[#E2E8F0] p-4"
                  >
                    <legend className="px-1 text-sm font-semibold text-[#0F172A]">
                      {idx + 1}. {q.prompt}
                    </legend>
                    <div className="space-y-2 pt-1">
                      {q.options.map((opt, optIdx) => (
                        <label
                          key={optIdx}
                          className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm hover:bg-slate-50"
                        >
                          <input
                            type="radio"
                            name={`q_${q.id}`}
                            checked={quizAnswers[q.id] === optIdx}
                            onChange={() =>
                              setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                            }
                            className="accent-[#2563EB]"
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ))}

                {quizVideo.quiz.attempts.length > 0 ? (
                  <div className="text-xs text-slate-500">
                    Previous attempts:{" "}
                    {quizVideo.quiz.attempts
                      .slice(0, 3)
                      .map((a) => `${a.score_percent}%`)
                      .join(", ")}
                  </div>
                ) : null}

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setQuizVideo(null)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={gradingQuiz}>
                    {gradingQuiz ? "Grading..." : "Submit Quiz"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
