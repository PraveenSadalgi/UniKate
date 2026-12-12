"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Clock, Loader2, Plus, Users, Video, X } from "lucide-react";
import type { RecruiterScheduleBundle } from "@/lib/data/interviews";
import { INTERVIEW_STATUS_LABELS } from "@/lib/validation/interviews";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/form-primitives";
import { EmptyState, PageHeader } from "@/components/ui/dashboard-primitives";

export function InterviewScheduleWorkspace({
  initialBundle,
  canManageSchedule,
}: {
  initialBundle: RecruiterScheduleBundle;
  canManageSchedule: boolean;
}) {
  const router = useRouter();
  const [bundle, setBundle] = useState(initialBundle);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(
    null
  );

  // Panel form
  const [panelTitle, setPanelTitle] = useState("");
  const [panelJobId, setPanelJobId] = useState("");
  const [panelDuration, setPanelDuration] = useState("30");
  const [panelMembers, setPanelMembers] = useState<Record<string, boolean>>({});
  const [creatingPanel, setCreatingPanel] = useState(false);

  // Schedule form
  const [selectedAppIds, setSelectedAppIds] = useState<Record<string, boolean>>({});
  const [selectedPanelId, setSelectedPanelId] = useState("");
  const [primaryInterviewerId, setPrimaryInterviewerId] = useState(
    initialBundle.interviewers[0]?.user_id ?? ""
  );
  const [firstSlotStart, setFirstSlotStart] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("30");
  const [bufferMinutes, setBufferMinutes] = useState("5");
  const [instructions, setInstructions] = useState("");
  const [scheduling, setScheduling] = useState(false);

  // Reschedule modal
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [rescheduleStart, setRescheduleStart] = useState("");
  const [rescheduleReason, setRescheduleReason] = useState("");

  async function refreshData() {
    const res = await fetch("/api/recruiter/interviews");
    if (res.ok) {
      setBundle((await res.json()) as RecruiterScheduleBundle);
    }
    router.refresh();
  }

  async function handleCreatePanel(e: React.FormEvent) {
    e.preventDefault();
    const memberUserIds = Object.entries(panelMembers)
      .filter(([, checked]) => checked)
      .map(([uid]) => uid);
    if (memberUserIds.length === 0) {
      setFeedback({ ok: false, msg: "Select at least one panel member." });
      return;
    }

    setCreatingPanel(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/recruiter/panels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: panelTitle,
          jobId: panelJobId || null,
          defaultDurationMinutes: Number(panelDuration),
          memberUserIds,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ ok: false, msg: json.error ?? "Panel creation failed." });
      } else {
        setPanelTitle("");
        setPanelMembers({});
        setFeedback({ ok: true, msg: "Interview panel created." });
        await refreshData();
      }
    } finally {
      setCreatingPanel(false);
    }
  }

  async function handleScheduleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const applicationIds = Object.entries(selectedAppIds)
      .filter(([, checked]) => checked)
      .map(([id]) => id);

    if (applicationIds.length === 0) {
      setFeedback({
        ok: false,
        msg: "Select at least one candidate application to schedule.",
      });
      return;
    }

    setScheduling(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/recruiter/interviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicationIds,
          panelId: selectedPanelId || null,
          primaryInterviewerId,
          firstSlotStart: new Date(firstSlotStart).toISOString(),
          durationMinutes: Number(durationMinutes),
          bufferMinutes: Number(bufferMinutes),
          instructions,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ ok: false, msg: json.error ?? "Scheduling failed." });
      } else {
        setSelectedAppIds({});
        setInstructions("");
        setFeedback({
          ok: true,
          msg: `Scheduled ${applicationIds.length} interview(s) and notified candidates.`,
        });
        await refreshData();
      }
    } finally {
      setScheduling(false);
    }
  }

  async function handleSessionAction(
    id: string,
    action: "cancel" | "reschedule",
    extra?: Record<string, unknown>
  ) {
    setFeedback(null);
    const res = await fetch(`/api/recruiter/interviews/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...extra }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setFeedback({ ok: false, msg: json.error ?? "Update failed." });
    } else {
      setRescheduleId(null);
      setRescheduleReason("");
      setFeedback({ ok: true, msg: `Interview ${action}d.` });
      await refreshData();
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Interview Scheduling & Panels"
        description="Configure panels, schedule conflict-free candidate slots, and coordinate live queues."
        actions={
          <Link
            href="/recruiter/queue"
            className="inline-flex items-center gap-2 rounded-lg bg-[#B45309] px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800"
          >
            <Clock className="h-4 w-4" />
            Open Live Queue
          </Link>
        }
      />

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

      {canManageSchedule ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Create Panel */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#0F766E]" />
                Create Interview Panel
              </CardTitle>
              <CardDescription>
                Group company interviewers and set default slot durations.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreatePanel} className="space-y-3.5">
                <div className="space-y-1">
                  <Label htmlFor="panelTitle">Panel title *</Label>
                  <Input
                    id="panelTitle"
                    required
                    value={panelTitle}
                    onChange={(e) => setPanelTitle(e.target.value)}
                    placeholder="Backend Engineering Round 1"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="panelJob">Linked job (optional)</Label>
                    <select
                      id="panelJob"
                      value={panelJobId}
                      onChange={(e) => setPanelJobId(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                    >
                      <option value="">All roles</option>
                      {bundle.jobs.map((j) => (
                        <option key={j.id} value={j.id}>
                          {j.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="panelDur">Default duration (mins)</Label>
                    <Input
                      id="panelDur"
                      type="number"
                      min={10}
                      max={240}
                      value={panelDuration}
                      onChange={(e) => setPanelDuration(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Panel members *</Label>
                  <div className="max-h-32 space-y-1.5 overflow-y-auto rounded-lg border border-[#E2E8F0] p-2.5">
                    {bundle.interviewers.map((m) => (
                      <label
                        key={m.user_id}
                        className="flex items-center gap-2 text-xs text-[#0F172A]"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(panelMembers[m.user_id])}
                          onChange={(e) =>
                            setPanelMembers((prev) => ({
                              ...prev,
                              [m.user_id]: e.target.checked,
                            }))
                          }
                          className="accent-[#0F766E]"
                        />
                        <span>
                          {m.fullName} ({m.role.replace("_", " ")})
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
                <Button type="submit" size="sm" disabled={creatingPanel}>
                  {creatingPanel ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Create Panel
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Schedule Interviews */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#0F766E]" />
                Schedule Candidates
              </CardTitle>
              <CardDescription>
                Select one or more shortlisted candidates for sequential conflict-checked slots.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleScheduleSubmit} className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label>Eligible candidates *</Label>
                  {bundle.schedulableApplications.length === 0 ? (
                    <p className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-slate-500">
                      No shortlisted or under-review applications available yet. Shortlist candidates in the ATS first.
                    </p>
                  ) : (
                    <div className="max-h-32 space-y-1.5 overflow-y-auto rounded-lg border border-[#E2E8F0] p-2.5">
                      {bundle.schedulableApplications.map((app) => (
                        <label
                          key={app.applicationId}
                          className="flex items-center justify-between gap-2 text-xs text-[#0F172A]"
                        >
                          <span className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={Boolean(selectedAppIds[app.applicationId])}
                              onChange={(e) =>
                                setSelectedAppIds((prev) => ({
                                  ...prev,
                                  [app.applicationId]: e.target.checked,
                                }))
                              }
                              className="accent-[#0F766E]"
                            />
                            <strong>{app.studentName}</strong> · {app.jobTitle}
                          </span>
                          <Badge variant="neutral">{app.status}</Badge>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="primaryInterviewer">Primary interviewer *</Label>
                    <select
                      id="primaryInterviewer"
                      required
                      value={primaryInterviewerId}
                      onChange={(e) => setPrimaryInterviewerId(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                    >
                      {bundle.interviewers.map((m) => (
                        <option key={m.user_id} value={m.user_id}>
                          {m.fullName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="panelSelect">Panel (optional)</Label>
                    <select
                      id="panelSelect"
                      value={selectedPanelId}
                      onChange={(e) => setSelectedPanelId(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                    >
                      <option value="">No panel</option>
                      {bundle.panels.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1 sm:col-span-1">
                    <Label htmlFor="firstSlot">First slot *</Label>
                    <Input
                      id="firstSlot"
                      type="datetime-local"
                      required
                      value={firstSlotStart}
                      onChange={(e) => setFirstSlotStart(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="slotDur">Duration (min)</Label>
                    <Input
                      id="slotDur"
                      type="number"
                      min={10}
                      max={240}
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="slotBuf">Buffer (min)</Label>
                    <Input
                      id="slotBuf"
                      type="number"
                      min={0}
                      max={60}
                      value={bufferMinutes}
                      onChange={(e) => setBufferMinutes(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="instructions">Candidate instructions</Label>
                  <Textarea
                    id="instructions"
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="Join 10 minutes early and test your camera/microphone..."
                  />
                </div>

                <Button type="submit" disabled={scheduling}>
                  {scheduling ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Scheduling...
                    </>
                  ) : (
                    "Schedule Selected Candidates"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Scheduled Sessions List */}
      <Card>
        <CardHeader>
          <CardTitle>Scheduled Interview Sessions ({bundle.sessions.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {bundle.sessions.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="No interviews scheduled yet"
              description="Shortlist applicants and assign an interviewer above to schedule structured sessions."
            />
          ) : (
            <div className="space-y-3">
              {bundle.sessions.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-[#0F172A]">
                        {s.studentName}
                      </p>
                      <Badge
                        variant={
                          s.status === "completed"
                            ? "success"
                            : s.status === "in_progress"
                              ? "default"
                              : s.status === "cancelled" || s.status === "no_show"
                                ? "destructive"
                                : "neutral"
                        }
                      >
                        {INTERVIEW_STATUS_LABELS[s.status]}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-600">
                      {s.jobTitle} · Interviewer: {s.interviewerName}
                      {s.panelTitle ? ` · Panel: ${s.panelTitle}` : ""}
                    </p>
                    <p className="text-xs text-slate-500">
                      {new Date(s.scheduled_start).toLocaleString()} ({s.duration_minutes} min)
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {s.status === "in_progress" ? (
                      <Link
                        href={`/interview/${s.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600"
                      >
                        <Video className="h-3.5 w-3.5" />
                        Join Room
                      </Link>
                    ) : null}

                    {canManageSchedule &&
                    !["completed", "cancelled", "no_show"].includes(s.status) ? (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setRescheduleId(s.id);
                            setRescheduleStart(s.scheduled_start.slice(0, 16));
                          }}
                        >
                          Reschedule
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => handleSessionAction(s.id, "cancel")}
                          className="text-red-600 hover:bg-red-50"
                        >
                          Cancel
                        </Button>
                      </>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reschedule Modal */}
      {rescheduleId ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0F172A]">
                Reschedule Interview
              </h3>
              <button
                type="button"
                onClick={() => setRescheduleId(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="newSlot">New date &amp; time</Label>
                <Input
                  id="newSlot"
                  type="datetime-local"
                  value={rescheduleStart}
                  onChange={(e) => setRescheduleStart(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="resReason">Reason</Label>
                <Input
                  id="resReason"
                  value={rescheduleReason}
                  onChange={(e) => setRescheduleReason(e.target.value)}
                  placeholder="Panel availability updated"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setRescheduleId(null)}
                >
                  Close
                </Button>
                <Button
                  type="button"
                  onClick={() =>
                    handleSessionAction(rescheduleId, "reschedule", {
                      scheduledStart: new Date(rescheduleStart).toISOString(),
                      reason: rescheduleReason,
                    })
                  }
                >
                  Save New Time
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
