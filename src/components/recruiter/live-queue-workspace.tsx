"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, CheckCircle2, Clock, Play, UserX, Video } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { RecruiterScheduleBundle, RecruiterSessionView } from "@/lib/data/interviews";
import { INTERVIEW_STATUS_LABELS } from "@/lib/validation/interviews";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/dashboard-primitives";

export function LiveQueueWorkspace({
  companyId,
  initialSessions,
}: {
  companyId: string;
  initialSessions: RecruiterSessionView[];
}) {
  const [sessions, setSessions] = useState(initialSessions);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");

  async function refreshQueue() {
    const res = await fetch("/api/recruiter/interviews");
    if (!res.ok) return;
    const bundle = (await res.json()) as RecruiterScheduleBundle;
    setSessions(bundle.sessions);
  }

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      .channel(`recruiter-queue-${companyId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "interview_sessions",
          filter: `company_id=eq.${companyId}`,
        },
        () => {
          void refreshQueue();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [companyId]);

  const activeQueue = useMemo(
    () =>
      sessions
        .filter(
          (s) => !["completed", "cancelled", "no_show"].includes(s.status)
        )
        .sort(
          (a, b) =>
            (a.queue_position ?? 9999) - (b.queue_position ?? 9999) ||
            new Date(a.scheduled_start).getTime() -
              new Date(b.scheduled_start).getTime()
        ),
    [sessions]
  );

  async function runQueueAction(
    sessionId: string,
    action: "admit" | "up_next" | "complete" | "no_show"
  ) {
    setBusyId(sessionId);
    setFeedback("");
    try {
      const res = await fetch(`/api/recruiter/interviews/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback(json.error ?? "Queue update failed.");
      } else {
        await refreshQueue();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function moveInQueue(index: number, direction: -1 | 1) {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= activeQueue.length) return;
    const reordered = [...activeQueue];
    const [moved] = reordered.splice(index, 1);
    if (!moved) return;
    reordered.splice(targetIdx, 0, moved);

    const res = await fetch("/api/recruiter/interviews/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionIdsInOrder: reordered.map((s) => s.id),
      }),
    });
    if (res.ok) {
      await refreshQueue();
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Live Interview Queue"
        description="Real-time candidate waiting queue with atomic admission, reordering, and no-show handling."
        actions={
          <Link
            href="/recruiter/interviews"
            className="inline-flex items-center rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] hover:bg-slate-50"
          >
            Manage Schedule
          </Link>
        }
      />

      {feedback ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {feedback}
        </div>
      ) : null}

      {activeQueue.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No active candidates in queue"
          description="Schedule candidate interviews to manage live check-ins and admit candidates into video rooms."
          actionLabel="Schedule Interviews"
          actionHref="/recruiter/interviews"
        />
      ) : (
        <div className="space-y-3">
          {activeQueue.map((s, idx) => (
            <Card key={s.id}>
              <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-sm font-bold text-[#2563EB]">
                    #{s.queue_position ?? idx + 1}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-[#0F172A]">
                        {s.studentName}
                      </p>
                      <Badge
                        variant={
                          s.status === "in_progress"
                            ? "success"
                            : s.status === "up_next" || s.status === "waiting"
                              ? "default"
                              : "neutral"
                        }
                      >
                        {INTERVIEW_STATUS_LABELS[s.status]}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-600">
                      {s.jobTitle} · Interviewer: {s.interviewerName}
                    </p>
                    <p className="text-xs text-slate-500">
                      Slot: {new Date(s.scheduled_start).toLocaleTimeString()} ({s.duration_minutes}m)
                      {s.checked_in_at
                        ? ` · Checked in at ${new Date(s.checked_in_at).toLocaleTimeString()}`
                        : " · Not checked in yet"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={idx === 0}
                    onClick={() => moveInQueue(idx, -1)}
                    aria-label="Move up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={idx === activeQueue.length - 1}
                    onClick={() => moveInQueue(idx, 1)}
                    aria-label="Move down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>

                  {s.status !== "in_progress" ? (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyId === s.id}
                        onClick={() => runQueueAction(s.id, "up_next")}
                      >
                        Up Next
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={busyId === s.id}
                        onClick={() => runQueueAction(s.id, "admit")}
                      >
                        <Play className="h-3.5 w-3.5" />
                        Admit
                      </Button>
                    </>
                  ) : (
                    <>
                      <Link
                        href={`/interview/${s.id}`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#10B981] px-3 text-xs font-semibold text-white hover:bg-emerald-600"
                      >
                        <Video className="h-3.5 w-3.5" />
                        Enter Room
                      </Link>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyId === s.id}
                        onClick={() => runQueueAction(s.id, "complete")}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Complete
                      </Button>
                    </>
                  )}

                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={busyId === s.id}
                    onClick={() => runQueueAction(s.id, "no_show")}
                    className="text-red-600 hover:bg-red-50"
                  >
                    <UserX className="h-3.5 w-3.5" />
                    No Show
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
