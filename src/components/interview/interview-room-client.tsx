"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  Mic,
  MicOff,
  PhoneOff,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Video,
  VideoOff,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  IntegrityEventItem,
  InterviewConsentView,
  InterviewFeedbackView,
  InterviewRoomBundle,
} from "@/lib/data/interview-room";
import { INTERVIEW_STATUS_LABELS } from "@/lib/validation/interviews";
import {
  INTEGRITY_EVENT_GUIDANCE,
  INTEGRITY_EVENT_LABELS,
  RECOMMENDATION_LABELS,
  type IntegrityEnforcementAction,
} from "@/lib/validation/integrity";
import { useWebRtcInterview } from "@/lib/webrtc/use-webrtc-interview";
import { useIntegrityMonitor } from "@/lib/integrity/use-integrity-monitor";
import type { InterviewStatus, RecommendationDecision } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/form-primitives";

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function InterviewRoomClient({
  bundle,
  currentUserId,
}: {
  bundle: InterviewRoomBundle;
  currentUserId: string;
}) {
  const { session, participantRole } = bundle;
  const [sessionStatus, setSessionStatus] = useState<InterviewStatus>(
    session.status
  );
  const [consent, setConsent] = useState<InterviewConsentView | null>(
    bundle.consent
  );
  const [events, setEvents] = useState<IntegrityEventItem[]>(
    bundle.integrityEvents
  );
  const [feedback, setFeedback] = useState<InterviewFeedbackView | null>(
    bundle.feedback
  );

  // Student consent form state
  const [consentChoice, setConsentChoice] = useState<boolean>(
    bundle.consent?.monitoring_consented ?? true
  );
  const [accommodationRequested, setAccommodationRequested] = useState<boolean>(
    bundle.consent?.accommodation_requested ?? false
  );
  const [accommodationNotes, setAccommodationNotes] = useState<string>(
    bundle.consent?.accommodation_notes ?? ""
  );
  const [savingConsent, setSavingConsent] = useState(false);
  const [consentBanner, setConsentBanner] = useState("");

  // Interviewer evaluation form state
  const [techScore, setTechScore] = useState<string>(
    bundle.feedback?.technical_score ? String(bundle.feedback.technical_score) : "4"
  );
  const [commScore, setCommScore] = useState<string>(
    bundle.feedback?.communication_score
      ? String(bundle.feedback.communication_score)
      : "4"
  );
  const [probScore, setProbScore] = useState<string>(
    bundle.feedback?.problem_solving_score
      ? String(bundle.feedback.problem_solving_score)
      : "4"
  );
  const [strengths, setStrengths] = useState(bundle.feedback?.strengths ?? "");
  const [areasForImprovement, setAreasForImprovement] = useState(
    bundle.feedback?.areas_for_improvement ?? ""
  );
  const [internalRemarks, setInternalRemarks] = useState(
    bundle.feedback?.internal_remarks ?? ""
  );
  const [recommendation, setRecommendation] =
    useState<RecommendationDecision>(bundle.feedback?.recommendation ?? "hire");
  const [shareWithStudent, setShareWithStudent] = useState<boolean>(
    bundle.feedback?.share_with_student ?? false
  );
  const [studentVisibleFeedback, setStudentVisibleFeedback] = useState(
    bundle.feedback?.student_visible_feedback ?? ""
  );
  const [suggestedTopicsRaw, setSuggestedTopicsRaw] = useState(
    (bundle.feedback?.suggested_learning_topics ?? []).join(", ")
  );
  const [savingFeedback, setSavingFeedback] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState("");

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [sessionActionBusy, setSessionActionBusy] = useState(false);
  const [enforcementAction, setEnforcementAction] =
    useState<IntegrityEnforcementAction>("none");
  const [enforcementMessage, setEnforcementMessage] = useState<string | null>(
    null
  );

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);

  const webrtc = useWebRtcInterview({
    sessionId: session.id,
    roomCode: session.room_code,
    participantId: currentUserId,
    participantRole,
  });

  const isJoined =
    webrtc.connectionState !== "idle" && webrtc.connectionState !== "ended";

  const monitoringActive =
    participantRole === "student" &&
    isJoined &&
    sessionStatus === "in_progress" &&
    Boolean(consent?.monitoring_consented) &&
    enforcementAction !== "kick";

  const monitor = useIntegrityMonitor({
    sessionId: session.id,
    enabled: monitoringActive,
    localVideoRef,
    cameraEnabled: webrtc.cameraEnabled,
    micEnabled: webrtc.micEnabled,
    unexpectedCameraDrop: webrtc.unexpectedCameraDrop,
    unexpectedMicDrop: webrtc.unexpectedMicDrop,
    connectionState: webrtc.connectionState,
    onEnforcementUpdate: (update) => {
      setEnforcementAction(update.action);
      setEnforcementMessage(update.message);
      if (update.action === "kick") {
        setSessionStatus("completed");
        void webrtc.leaveRoom();
      }
    },
  });

  // Bind streams to video elements
  useEffect(() => {
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = webrtc.localStream;
    }
  }, [webrtc.localStream]);

  useEffect(() => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = webrtc.remoteStream;
    }
  }, [webrtc.remoteStream]);

  // Live duration timer while connected or in room
  useEffect(() => {
    if (!isJoined) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isJoined]);

  // Realtime sync + 4s polling fallback for session status, consent updates, and integrity events
  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      .channel(`room-db-sync-${session.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "interview_sessions",
          filter: `id=eq.${session.id}`,
        },
        (payload) => {
          const nextStatus = payload.new?.status as InterviewStatus | undefined;
          if (nextStatus) setSessionStatus(nextStatus);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "integrity_events",
          filter: `session_id=eq.${session.id}`,
        },
        (payload) => {
          if (participantRole !== "interviewer") return;
          const row = payload.new as IntegrityEventItem | undefined;
          if (!row?.id) return;
          setEvents((prev) =>
            prev.some((e) => e.id === row.id) ? prev : [...prev, row]
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "interview_consent_records",
          filter: `session_id=eq.${session.id}`,
        },
        (payload) => {
          const row = payload.new as InterviewConsentView | undefined;
          if (row?.id) setConsent(row);
        }
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          void supabase.removeChannel(channel);
        }
      });

    const pollTimer = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/interviews/${session.id}/integrity-events`);
        if (!res.ok) return;
        const json = (await res.json()) as {
          sessionStatus?: InterviewStatus;
          events?: IntegrityEventItem[];
          enforcementAction?: IntegrityEnforcementAction;
          enforcementMessage?: string | null;
        };
        if (json.sessionStatus) {
          setSessionStatus(json.sessionStatus);
        }
        if (participantRole === "student" && json.enforcementAction) {
          setEnforcementAction(json.enforcementAction);
          setEnforcementMessage(json.enforcementMessage ?? null);
        }
        if (participantRole === "interviewer" && Array.isArray(json.events)) {
          setEvents(json.events);
        }
      } catch {
        // Ignore transient polling hiccups
      }
    }, 4000);

    return () => {
      window.clearInterval(pollTimer);
      void supabase.removeChannel(channel);
    };
  }, [participantRole, session.id]);

  const { leaveRoom } = webrtc;
  useEffect(() => {
    if (
      participantRole === "student" &&
      enforcementAction === "kick" &&
      isJoined
    ) {
      void leaveRoom();
    }
  }, [enforcementAction, isJoined, leaveRoom, participantRole]);

  async function handleSaveConsent(e: React.FormEvent) {
    e.preventDefault();
    setSavingConsent(true);
    setConsentBanner("");
    try {
      const res = await fetch(`/api/interviews/${session.id}/consent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          monitoringConsented: consentChoice,
          accommodationRequested,
          accommodationNotes,
        }),
      });
      const json = (await res.json()) as {
        consent?: InterviewConsentView;
        error?: string;
      };
      if (!res.ok || !json.consent) {
        setConsentBanner(json.error ?? "Unable to save consent preferences.");
        return;
      }
      setConsent(json.consent);
      setConsentBanner("Consent & accommodation preference saved.");
    } finally {
      setSavingConsent(false);
    }
  }

  async function handleAdmitOrComplete(action: "admit" | "complete") {
    setSessionActionBusy(true);
    try {
      const res = await fetch(`/api/recruiter/interviews/${session.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          session?: { status?: InterviewStatus };
        };
        if (json.session?.status) {
          setSessionStatus(json.session.status);
        } else {
          setSessionStatus(action === "admit" ? "in_progress" : "completed");
        }
        if (action === "complete") {
          await webrtc.leaveRoom();
        }
      }
    } finally {
      setSessionActionBusy(false);
    }
  }

  async function handleSaveFeedback(e: React.FormEvent) {
    e.preventDefault();
    setSavingFeedback(true);
    setFeedbackNotice("");
    try {
      const topics = suggestedTopicsRaw
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await fetch(`/api/interviews/${session.id}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          technicalScore: techScore ? Number(techScore) : null,
          communicationScore: commScore ? Number(commScore) : null,
          problemSolvingScore: probScore ? Number(probScore) : null,
          strengths,
          areasForImprovement,
          internalRemarks,
          recommendation,
          shareWithStudent,
          studentVisibleFeedback,
          suggestedLearningTopics: topics,
        }),
      });
      const json = (await res.json()) as {
        feedback?: InterviewFeedbackView;
        error?: string;
      };
      if (!res.ok || !json.feedback) {
        setFeedbackNotice(json.error ?? "Failed to save feedback.");
        return;
      }
      setFeedback(json.feedback);
      setFeedbackNotice(
        shareWithStudent
          ? "Feedback saved and shared with the student."
          : "Feedback saved internally."
      );
    } finally {
      setSavingFeedback(false);
    }
  }

  const backHref =
    participantRole === "interviewer" ? "/recruiter/queue" : "/student/interviews";

  const canStudentJoin =
    participantRole === "interviewer" ||
    (Boolean(consent) &&
      enforcementAction !== "kick" &&
      ["in_progress", "up_next", "waiting", "checked_in"].includes(
        sessionStatus
      ));

  const connectionBadge = useMemo(() => {
    switch (webrtc.connectionState) {
      case "connected":
        return <Badge variant="success">Connected</Badge>;
      case "connecting":
      case "requesting_media":
        return <Badge variant="navy">Connecting...</Badge>;
      case "reconnecting":
        return <Badge variant="warning">Reconnecting...</Badge>;
      case "disconnected":
        return <Badge variant="warning">Peer Disconnected</Badge>;
      case "ended":
        return <Badge variant="neutral">Session Ended</Badge>;
      default:
        return <Badge variant="neutral">Ready to Join</Badge>;
    }
  }, [webrtc.connectionState]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      {/* Top Room Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white px-5 py-4 shadow-xs">
        <div className="space-y-1">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to {participantRole === "interviewer" ? "Live Queue" : "Interviews"}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-bold text-[#0F172A]">
              {session.jobTitle} · {session.companyName}
            </h1>
            <Badge>{INTERVIEW_STATUS_LABELS[sessionStatus]}</Badge>
            {connectionBadge}
          </div>
          <p className="text-xs text-slate-500">
            Candidate: <span className="font-medium text-slate-700">{session.studentName}</span> ·
            Interviewer: <span className="font-medium text-slate-700">{session.interviewerName}</span> ·
            Scheduled {session.duration_minutes} min
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 font-mono text-sm font-semibold text-[#0F172A]">
            <Clock className="h-4 w-4 text-[#2563EB]" />
            {formatDuration(elapsedSeconds)}
          </div>

          {participantRole === "interviewer" &&
            ["scheduled", "checked_in", "waiting", "up_next"].includes(
              sessionStatus
            ) && (
              <Button
                size="sm"
                onClick={() => void handleAdmitOrComplete("admit")}
                disabled={sessionActionBusy}
              >
                <UserCheck className="mr-1.5 h-4 w-4" />
                Admit Candidate
              </Button>
            )}

          {participantRole === "interviewer" && sessionStatus === "in_progress" && (
            <Button
              size="sm"
              variant="destructive"
              onClick={() => void handleAdmitOrComplete("complete")}
              disabled={sessionActionBusy}
            >
              <CheckCircle2 className="mr-1.5 h-4 w-4" />
              Complete &amp; End
            </Button>
          )}
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Video Stage & Controls */}
        <div className="space-y-4 lg:col-span-8">
          {/* Student Informed Consent Gate */}
          {participantRole === "student" && (
            <Card className="border-[#BFDBFE] bg-[#EFF6FF]/60">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <ShieldCheck className="h-5 w-5 text-[#2563EB]" />
                  Responsible Interview Monitoring — Informed Consent
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveConsent} className="space-y-3 text-xs text-slate-700">
                  <div className="rounded-lg border border-[#DBEAFE] bg-white p-3 leading-relaxed">
                    <p className="font-semibold text-[#0F172A]">
                      Our Principle: Flag, Not Reject
                    </p>
                    <p className="mt-1">
                      If enabled, your browser checks locally for face count, tab visibility, and media/network interruptions and logs timestamps for interviewer context only. UniKate{" "}
                      <span className="font-semibold">never</span> records audio/video by default, never computes cheating scores, never reads emotions or biometric identity, and never auto-rejects candidates.
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-[#E2E8F0] bg-white p-3">
                      <input
                        type="checkbox"
                        checked={consentChoice}
                        onChange={(e) => setConsentChoice(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#2563EB]"
                      />
                      <span>
                        <span className="block font-semibold text-[#0F172A]">
                          I consent to responsible session monitoring
                        </span>
                        <span className="text-slate-500">
                          You can request an accommodation if needed.
                        </span>
                      </span>
                    </label>

                    <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-[#E2E8F0] bg-white p-3">
                      <input
                        type="checkbox"
                        checked={accommodationRequested}
                        onChange={(e) =>
                          setAccommodationRequested(e.target.checked)
                        }
                        className="mt-0.5 h-4 w-4 accent-[#2563EB]"
                      />
                      <span>
                        <span className="block font-semibold text-[#0F172A]">
                          Request accessibility accommodation
                        </span>
                        <span className="text-slate-500">
                          Visible to your interviewer for fair context.
                        </span>
                      </span>
                    </label>
                  </div>

                  {accommodationRequested && (
                    <div>
                      <label className="mb-1 block font-medium text-slate-700">
                        Accommodation Notes (Optional)
                      </label>
                      <Input
                        value={accommodationNotes}
                        onChange={(e) => setAccommodationNotes(e.target.value)}
                        placeholder="e.g., Screen reader in use, shared study lighting, frequent note-taking..."
                      />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Button type="submit" size="sm" disabled={savingConsent}>
                      {savingConsent
                        ? "Saving..."
                        : consent
                        ? "Update Consent Record"
                        : "Confirm & Save Consent"}
                    </Button>
                    {consent && (
                      <span className="text-emerald-700">
                        Saved ({consent.monitoring_consented ? "Monitoring consented" : "Opted out / accommodation"}
                        )
                      </span>
                    )}
                  </div>
                  {consentBanner && (
                    <p className="font-medium text-[#2563EB]">{consentBanner}</p>
                  )}
                </form>
              </CardContent>
            </Card>
          )}

          {participantRole === "student" && enforcementAction === "warn" && enforcementMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border-2 border-amber-400 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-950 shadow-xs"
            >
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <p>{enforcementMessage}</p>
            </div>
          )}

          {participantRole === "student" && enforcementAction === "kick" && (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-xl border-2 border-red-400 bg-red-50 px-5 py-4 text-sm text-red-900 shadow-xs"
            >
              <div className="flex items-start gap-2.5 font-semibold">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                <p>
                  {enforcementMessage ||
                    "You have been removed from the interview meeting after 3 recorded integrity violations."}
                </p>
              </div>
              <div>
                <Link
                  href="/student/interviews"
                  className="inline-flex items-center rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
                >
                  Return to My Interviews
                </Link>
              </div>
            </div>
          )}

          {/* Video Stage */}
          <Card className="overflow-hidden border-[#0F172A]/15 bg-[#0F172A] text-white">
            <div className="relative aspect-video w-full bg-[#0F172A]">
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="h-full w-full object-cover"
              />

              {(!webrtc.remoteStream ||
                webrtc.remoteStream.getTracks().length === 0) && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/10">
                    <Video className="h-8 w-8 text-blue-300" />
                  </div>
                  <p className="text-sm font-semibold">
                    {isJoined
                      ? `Waiting for ${
                          participantRole === "student"
                            ? session.interviewerName
                            : session.studentName
                        } to join the video room...`
                      : "Click Join Video Room below to start your camera and microphone."}
                  </p>
                  {participantRole === "student" && !consent && (
                    <p className="text-xs text-amber-300">
                      Please save your consent &amp; accommodation preference above first.
                    </p>
                  )}
                </div>
              )}

              {/* Local Video PIP */}
              <div className="absolute right-4 bottom-4 aspect-video w-44 overflow-hidden rounded-xl border border-white/20 bg-slate-900 shadow-lg sm:w-52">
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="h-full w-full -scale-x-100 object-cover"
                />
                {!webrtc.cameraEnabled && (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-900/90 text-xs text-slate-300">
                    Camera Off
                  </div>
                )}
                <span className="absolute bottom-1.5 left-2 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">
                  You ({participantRole})
                </span>
              </div>

              {/* Transparent Privacy Pill */}
              <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-medium text-slate-200">
                  No recording by default
                </span>
                {participantRole === "student" && monitoringActive && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/90 px-2.5 py-1 text-[11px] font-medium text-white">
                    <Eye className="h-3 w-3" />
                    {monitor.cvStatus === "active"
                      ? `CV Active${
                          monitor.lastObservedFaceCount !== null
                            ? ` (${monitor.lastObservedFaceCount} face)`
                            : ""
                        }`
                      : "Browser Signals Active"}
                  </span>
                )}
              </div>
            </div>

            {/* Bottom Controls */}
            <CardContent className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#0F172A] p-4">
              <div className="flex flex-wrap items-center gap-2">
                {!isJoined ? (
                  <Button
                    onClick={() => void webrtc.joinRoom()}
                    disabled={
                      !canStudentJoin ||
                      webrtc.connectionState === "requesting_media"
                    }
                  >
                    <Video className="mr-1.5 h-4 w-4" />
                    {webrtc.connectionState === "requesting_media"
                      ? "Requesting Camera & Mic..."
                      : "Join Video Room"}
                  </Button>
                ) : (
                  <>
                    <Button
                      size="sm"
                      variant={webrtc.micEnabled ? "secondary" : "destructive"}
                      onClick={webrtc.toggleMic}
                    >
                      {webrtc.micEnabled ? (
                        <>
                          <Mic className="mr-1.5 h-4 w-4" /> Mute
                        </>
                      ) : (
                        <>
                          <MicOff className="mr-1.5 h-4 w-4" /> Unmute
                        </>
                      )}
                    </Button>

                    <Button
                      size="sm"
                      variant={webrtc.cameraEnabled ? "secondary" : "destructive"}
                      onClick={webrtc.toggleCamera}
                    >
                      {webrtc.cameraEnabled ? (
                        <>
                          <Video className="mr-1.5 h-4 w-4" /> Camera Off
                        </>
                      ) : (
                        <>
                          <VideoOff className="mr-1.5 h-4 w-4" /> Camera On
                        </>
                      )}
                    </Button>

                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void webrtc.reconnect()}
                    >
                      <RefreshCw className="mr-1.5 h-4 w-4" />
                      Reconnect
                    </Button>

                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => void webrtc.leaveRoom()}
                    >
                      <PhoneOff className="mr-1.5 h-4 w-4" />
                      Leave Room
                    </Button>
                  </>
                )}
              </div>

              {isJoined && (
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-200">
                  {webrtc.cameras.length > 0 && (
                    <select
                      aria-label="Camera device"
                      value={webrtc.selectedCameraId}
                      onChange={(e) =>
                        void webrtc.switchDevice("videoinput", e.target.value)
                      }
                      className="rounded-lg border border-white/20 bg-slate-800 px-2 py-1.5 text-xs text-white"
                    >
                      {webrtc.cameras.map((cam) => (
                        <option key={cam.deviceId} value={cam.deviceId}>
                          {cam.label}
                        </option>
                      ))}
                    </select>
                  )}
                  {webrtc.microphones.length > 0 && (
                    <select
                      aria-label="Microphone device"
                      value={webrtc.selectedMicId}
                      onChange={(e) =>
                        void webrtc.switchDevice("audioinput", e.target.value)
                      }
                      className="rounded-lg border border-white/20 bg-slate-800 px-2 py-1.5 text-xs text-white"
                    >
                      {webrtc.microphones.map((mic) => (
                        <option key={mic.deviceId} value={mic.deviceId}>
                          {mic.label}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {webrtc.errorMessage && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{webrtc.errorMessage}</p>
            </div>
          )}

          {session.instructions && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Interview Instructions</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-slate-600">
                {session.instructions}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: Integrity Timeline (Interviewer Only) & Evaluation */}
        <div className="space-y-4 lg:col-span-4">
          {participantRole === "interviewer" ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between text-base">
                  <span className="flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-[#2563EB]" />
                    Integrity Event Timeline
                  </span>
                  <Badge variant="neutral">{events.length} logged</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="rounded-lg border border-[#E2E8F0] bg-[#EFF6FF] p-2.5 text-[11px] text-[#1E3A8A]">
                  <strong>Flag, not reject:</strong> Observable events provide session context only and never serve as standalone proof or automated rejection.
                </div>

                {consent && (
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-xs">
                    <p className="font-semibold text-[#0F172A]">
                      Candidate Consent:{" "}
                      {consent.monitoring_consented ? "Granted" : "Opted Out"}
                    </p>
                    {consent.accommodation_requested && (
                      <p className="mt-1 text-amber-800">
                        Accommodation requested:{" "}
                        {consent.accommodation_notes || "Yes"}
                      </p>
                    )}
                  </div>
                )}

                {events.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-500">
                    No integrity observations recorded for this session.
                  </p>
                ) : (
                  <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
                    {events.map((ev) => (
                      <li
                        key={ev.id}
                        className="rounded-lg border border-[#E2E8F0] bg-white p-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#0F172A]">
                            {INTEGRITY_EVENT_LABELS[ev.event_type]}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {new Date(ev.occurred_at).toLocaleTimeString()}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-500">
                          {INTEGRITY_EVENT_GUIDANCE[ev.event_type]}
                          {ev.duration_seconds
                            ? ` (Observed ~${ev.duration_seconds}s)`
                            : ""}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <ShieldCheck className="h-4 w-4 text-[#2563EB]" />
                  Session Privacy &amp; Status
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs text-slate-600">
                <p>
                  Audio and video are <strong>not</strong> recorded by default.
                </p>
                <p>
                  Status:{" "}
                  <strong className="text-[#0F172A]">
                    {consent
                      ? consent.monitoring_consented
                        ? "Consent saved (monitoring active when In Progress)"
                        : "Monitoring opted out"
                      : "Pending consent selection"}
                  </strong>
                </p>
                {consent?.accommodation_requested && (
                  <p className="text-amber-800">
                    Accommodation noted:{" "}
                    {consent.accommodation_notes || "Requested"}
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Interviewer Evaluation Form OR Student Feedback View */}
          {participantRole === "interviewer" ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">
                  Structured Interview Feedback
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveFeedback} className="space-y-3 text-xs">
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="mb-1 block font-medium text-slate-700">
                        Technical (1–5)
                      </label>
                      <Input
                        type="number"
                        min={1}
                        max={5}
                        value={techScore}
                        onChange={(e) => setTechScore(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-slate-700">
                        Comm. (1–5)
                      </label>
                      <Input
                        type="number"
                        min={1}
                        max={5}
                        value={commScore}
                        onChange={(e) => setCommScore(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-slate-700">
                        Problem (1–5)
                      </label>
                      <Input
                        type="number"
                        min={1}
                        max={5}
                        value={probScore}
                        onChange={(e) => setProbScore(e.target.value)}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block font-medium text-slate-700">
                      Recommendation
                    </label>
                    <select
                      value={recommendation}
                      onChange={(e) =>
                        setRecommendation(
                          e.target.value as RecommendationDecision
                        )
                      }
                      className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs text-[#0F172A]"
                    >
                      {(
                        Object.keys(RECOMMENDATION_LABELS) as RecommendationDecision[]
                      ).map((key) => (
                        <option key={key} value={key}>
                          {RECOMMENDATION_LABELS[key]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-medium text-slate-700">
                      Candidate Strengths
                    </label>
                    <Textarea
                      rows={2}
                      value={strengths}
                      onChange={(e) => setStrengths(e.target.value)}
                      placeholder="Key strengths demonstrated..."
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-medium text-slate-700">
                      Areas for Improvement
                    </label>
                    <Textarea
                      rows={2}
                      value={areasForImprovement}
                      onChange={(e) => setAreasForImprovement(e.target.value)}
                      placeholder="Constructive areas for growth..."
                    />
                  </div>

                  <div>
                    <label className="mb-1 block font-medium text-slate-700">
                      Internal Recruiter Remarks (Private)
                    </label>
                    <Textarea
                      rows={2}
                      value={internalRemarks}
                      onChange={(e) => setInternalRemarks(e.target.value)}
                      placeholder="Only visible to authorized company members..."
                    />
                  </div>

                  <label className="flex cursor-pointer items-center gap-2 pt-1 font-medium text-[#0F172A]">
                    <input
                      type="checkbox"
                      checked={shareWithStudent}
                      onChange={(e) => setShareWithStudent(e.target.checked)}
                      className="h-4 w-4 accent-[#2563EB]"
                    />
                    Share constructive feedback with student
                  </label>

                  {shareWithStudent && (
                    <>
                      <div>
                        <label className="mb-1 block font-medium text-slate-700">
                          Student-Visible Summary
                        </label>
                        <Textarea
                          rows={2}
                          value={studentVisibleFeedback}
                          onChange={(e) =>
                            setStudentVisibleFeedback(e.target.value)
                          }
                          placeholder="Actionable guidance shared with the candidate..."
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-medium text-slate-700">
                          Suggested AI Learning Topics (comma-separated)
                        </label>
                        <Input
                          value={suggestedTopicsRaw}
                          onChange={(e) => setSuggestedTopicsRaw(e.target.value)}
                          placeholder="e.g., Docker, System Design, SQL Indexing"
                        />
                      </div>
                    </>
                  )}

                  <Button
                    type="submit"
                    size="sm"
                    className="w-full"
                    disabled={savingFeedback}
                  >
                    {savingFeedback ? "Saving..." : "Submit Interview Feedback"}
                  </Button>

                  {feedbackNotice && (
                    <p className="text-center font-medium text-emerald-700">
                      {feedbackNotice}
                    </p>
                  )}
                </form>
              </CardContent>
            </Card>
          ) : (
            feedback && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">
                    Recruiter Shared Feedback
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs text-slate-700">
                  <Badge variant="navy">
                    {RECOMMENDATION_LABELS[feedback.recommendation]}
                  </Badge>
                  {feedback.student_visible_feedback && (
                    <p>{feedback.student_visible_feedback}</p>
                  )}
                  {feedback.suggested_learning_topics.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {feedback.suggested_learning_topics.map((topic) => (
                        <Link
                          key={topic}
                          href={`/student/learning?topic=${encodeURIComponent(
                            topic
                          )}`}
                          className="rounded-full bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-semibold text-[#2563EB] hover:bg-blue-100"
                        >
                          Learn {topic} with AI
                        </Link>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          )}
        </div>
      </div>
    </div>
  );
}
