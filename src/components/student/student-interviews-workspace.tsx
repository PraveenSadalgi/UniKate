"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Clock,
  Loader2,
  Mic,
  Sparkles,
  Video,
  X,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { StudentInterviewItem } from "@/lib/data/interviews";
import { INTERVIEW_STATUS_LABELS } from "@/lib/validation/interviews";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/dashboard-primitives";

export function StudentInterviewsWorkspace({
  studentId,
  initialInterviews,
}: {
  studentId: string;
  initialInterviews: StudentInterviewItem[];
}) {
  const [interviews, setInterviews] = useState(initialInterviews);
  const [checkingInId, setCheckingInId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState("");

  // Camera & Mic pre-flight tester
  const [deviceCheckOpen, setDeviceCheckOpen] = useState(false);
  const [deviceError, setDeviceError] = useState("");
  const [micLevel, setMicLevel] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  async function refreshInterviews() {
    const res = await fetch("/api/student/interviews");
    if (!res.ok) return;
    const json = (await res.json()) as { interviews: StudentInterviewItem[] };
    setInterviews(json.interviews);
  }

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      .channel(`student-interviews-${studentId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "interview_sessions",
          filter: `student_id=eq.${studentId}`,
        },
        () => {
          void refreshInterviews();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [studentId]);

  const hasWaitingSession = useMemo(
    () =>
      interviews.some((i) =>
        ["checked_in", "waiting", "up_next", "in_progress"].includes(i.status)
      ),
    [interviews]
  );

  useEffect(() => {
    if (!hasWaitingSession) return;
    const timer = setInterval(() => {
      void refreshInterviews();
    }, 6000);
    return () => clearInterval(timer);
  }, [hasWaitingSession]);

  function stopMediaTest() {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setMicLevel(0);
    setDeviceCheckOpen(false);
  }

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (audioCtxRef.current) void audioCtxRef.current.close();
    };
  }, []);

  async function startMediaTest() {
    setDeviceError("");
    setDeviceCheckOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(dataArray);
        const avg =
          dataArray.reduce((sum, val) => sum + val, 0) / dataArray.length;
        setMicLevel(Math.min(100, Math.round((avg / 128) * 100)));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch (err) {
      setDeviceError(
        err instanceof Error
          ? err.message
          : "Camera or microphone permission was denied."
      );
    }
  }

  async function handleCheckIn(sessionId: string) {
    setCheckingInId(sessionId);
    setFeedbackMsg("");
    try {
      const res = await fetch(`/api/student/interviews/${sessionId}/check-in`, {
        method: "POST",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedbackMsg(json.error ?? "Unable to check in.");
      } else {
        await refreshInterviews();
      }
    } finally {
      setCheckingInId(null);
    }
  }

  const upcoming = interviews.filter((i) =>
    ["scheduled", "rescheduled", "checked_in", "waiting", "up_next", "in_progress"].includes(
      i.status
    )
  );
  const completed = interviews.filter((i) =>
    ["completed", "no_show", "cancelled"].includes(i.status)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Interviews & Virtual Waiting Room"
        description="Check in for scheduled interviews, monitor your live queue position, test devices, and view feedback."
        actions={
          <Button type="button" variant="outline" onClick={startMediaTest}>
            <Camera className="h-4 w-4" />
            Test Camera &amp; Mic
          </Button>
        }
      />

      {feedbackMsg ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {feedbackMsg}
        </div>
      ) : null}

      {/* Upcoming & Waiting Room */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-[#0F172A]">
          Upcoming Interviews ({upcoming.length})
        </h2>

        {upcoming.length === 0 ? (
          <EmptyState
            icon={Video}
            title="No upcoming interviews scheduled"
            description="When a company shortlists your application and schedules an interview, it will appear here with waiting room access."
            actionLabel="View My Applications"
            actionHref="/student/applications"
          />
        ) : (
          <div className="space-y-4">
            {upcoming.map((item) => {
              const inWaitingRoom = ["checked_in", "waiting", "up_next"].includes(
                item.status
              );

              return (
                <Card key={item.id}>
                  <CardContent className="space-y-4 p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-[#0F172A]">
                            {item.jobTitle}
                          </h3>
                          <Badge
                            variant={
                              item.status === "in_progress"
                                ? "success"
                                : item.status === "up_next"
                                  ? "warning"
                                  : "default"
                            }
                          >
                            {INTERVIEW_STATUS_LABELS[item.status]}
                          </Badge>
                        </div>
                        <p className="text-sm font-medium text-slate-700">
                          {item.companyName}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Scheduled: {new Date(item.scheduled_start).toLocaleString()} (
                          {item.duration_minutes} mins)
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {["scheduled", "rescheduled"].includes(item.status) ? (
                          <Button
                            type="button"
                            disabled={checkingInId === item.id}
                            onClick={() => handleCheckIn(item.id)}
                          >
                            {checkingInId === item.id ? (
                              <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Checking in...
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="h-4 w-4" />
                                Check In to Waiting Room
                              </>
                            )}
                          </Button>
                        ) : null}

                        {item.status === "in_progress" ? (
                          <Link
                            href={`/interview/${item.id}`}
                            className="inline-flex items-center gap-2 rounded-lg bg-[#10B981] px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600"
                          >
                            <Video className="h-4 w-4" />
                            Join Interview Room
                          </Link>
                        ) : null}
                      </div>
                    </div>

                    {inWaitingRoom ? (
                      <div className="grid gap-3 rounded-xl border border-blue-200 bg-[#EFF6FF] p-4 sm:grid-cols-3">
                        <div>
                          <p className="text-xs font-medium text-slate-600">
                            Queue Position
                          </p>
                          <p className="text-xl font-bold text-[#2563EB]">
                            #{item.queue_position ?? 1}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-slate-600">
                            Candidates Ahead
                          </p>
                          <p className="text-xl font-bold text-[#0F172A]">
                            {item.candidatesAhead}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-slate-600">
                            Estimated Wait
                          </p>
                          <p className="flex items-center gap-1 text-xl font-bold text-[#0F172A]">
                            <Clock className="h-4 w-4 text-[#2563EB]" />
                            ~{item.estimatedWaitMinutes} min
                          </p>
                        </div>
                      </div>
                    ) : null}

                    {item.instructions ? (
                      <p className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs text-slate-600">
                        <strong>Instructions:</strong> {item.instructions}
                      </p>
                    ) : null}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Completed History & Recruiter Feedback */}
      {completed.length > 0 ? (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-[#0F172A]">
            Completed &amp; Past Interviews ({completed.length})
          </h2>
          <div className="space-y-3">
            {completed.map((item) => (
              <Card key={item.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">
                      {item.jobTitle} · {item.companyName}
                    </CardTitle>
                    <Badge variant="neutral">
                      {INTERVIEW_STATUS_LABELS[item.status]}
                    </Badge>
                  </div>
                  <CardDescription>
                    {new Date(item.scheduled_start).toLocaleString()}
                  </CardDescription>
                </CardHeader>
                {item.feedback ? (
                  <CardContent className="space-y-2 text-sm">
                    {item.feedback.student_visible_feedback ? (
                      <p className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-slate-700">
                        {item.feedback.student_visible_feedback}
                      </p>
                    ) : null}
                    {item.feedback.suggested_learning_topics.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="text-xs font-semibold text-slate-600">
                          Recommended topics:
                        </span>
                        {item.feedback.suggested_learning_topics.map((topic) => (
                          <Link
                            key={topic}
                            href={`/student/learning?skill=${encodeURIComponent(topic)}`}
                            className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-semibold text-[#2563EB] hover:bg-blue-100"
                          >
                            <Sparkles className="h-3 w-3" />
                            Learn {topic} with AI
                          </Link>
                        ))}
                      </div>
                    ) : null}
                  </CardContent>
                ) : null}
              </Card>
            ))}
          </div>
        </div>
      ) : null}

      {/* Camera & Mic Pre-Flight Modal */}
      {deviceCheckOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0F172A]">
                Camera &amp; Microphone Check
              </h3>
              <button
                type="button"
                onClick={stopMediaTest}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {deviceError ? (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {deviceError}
              </div>
            ) : (
              <div className="space-y-4">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="aspect-video w-full rounded-xl bg-black object-cover"
                />
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Mic className="h-3.5 w-3.5 text-[#2563EB]" />
                      Microphone input level
                    </span>
                    <span>{micLevel}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#10B981] transition-all"
                      style={{ width: `${micLevel}%` }}
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="mt-5 flex justify-end">
              <Button type="button" onClick={stopMediaTest}>
                Done Testing
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
