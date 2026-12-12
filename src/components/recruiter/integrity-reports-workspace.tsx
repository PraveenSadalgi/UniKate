"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  ShieldAlert,
  ShieldCheck,
  Video,
} from "lucide-react";
import type { RecruiterIntegrityReportSession } from "@/lib/data/interview-room";
import { INTERVIEW_STATUS_LABELS } from "@/lib/validation/interviews";
import {
  INTEGRITY_EVENT_GUIDANCE,
  INTEGRITY_EVENT_LABELS,
  RECOMMENDATION_LABELS,
} from "@/lib/validation/integrity";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/dashboard-primitives";
import { Input } from "@/components/ui/form-primitives";

type ReportFilter = "all" | "with_events" | "accommodations" | "feedback_submitted";

export function IntegrityReportsWorkspace({
  initialReports,
}: {
  initialReports: RecruiterIntegrityReportSession[];
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ReportFilter>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialReports.filter((item) => {
      if (
        q &&
        !item.studentName.toLowerCase().includes(q) &&
        !item.jobTitle.toLowerCase().includes(q) &&
        !item.interviewerName.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (filter === "with_events" && item.events.length === 0) return false;
      if (filter === "accommodations" && !item.consent?.accommodation_requested) {
        return false;
      }
      if (filter === "feedback_submitted" && !item.feedback) return false;
      return true;
    });
  }, [filter, initialReports, query]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integrity Reports & Evaluations"
        description="Review consent-based observable session timelines in context alongside interviewer feedback."
      />

      <div className="rounded-xl border border-[#BFDBFE] bg-[#E6F4F1] px-4 py-3 text-xs text-[#134E4A]">
        <strong>Responsible Monitoring Principle — Flag, Not Reject:</strong>{" "}
        Recorded events reflect observable camera/visibility/connectivity interruptions only. UniKate never computes cheating scores, infers emotion or dishonesty, or auto-rejects candidates. Review every event in light of accommodations and candidate context.
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="w-full max-w-sm">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by candidate, role, or interviewer..."
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", "All Sessions"],
              ["with_events", "With Logged Events"],
              ["accommodations", "Accommodations Requested"],
              ["feedback_submitted", "Feedback Submitted"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                filter === key
                  ? "bg-[#B45309] text-white"
                  : "border border-[#E2E8F0] bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No matching interview reports"
          description="Scheduled, in-progress, and completed interviews for your company appear here with consent logs, observable events, and evaluations."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((report) => (
            <Card key={report.id}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-base">
                        {report.studentName}
                      </CardTitle>
                      <Badge>{INTERVIEW_STATUS_LABELS[report.status]}</Badge>
                      {report.consent && (
                        <Badge
                          variant={
                            report.consent.monitoring_consented
                              ? "success"
                              : "warning"
                          }
                        >
                          {report.consent.monitoring_consented
                            ? "Monitoring Consented"
                            : "Monitoring Opted Out"}
                        </Badge>
                      )}
                      {report.consent?.accommodation_requested && (
                        <Badge variant="navy">Accommodation Requested</Badge>
                      )}
                      {report.feedback && (
                        <Badge variant="success">
                          <CheckCircle2 className="mr-1 h-3 w-3" />
                          {RECOMMENDATION_LABELS[report.feedback.recommendation]}
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {report.jobTitle} · Interviewer: {report.interviewerName} ·{" "}
                      {new Date(report.scheduled_start).toLocaleString()} (
                      {report.duration_minutes} mins)
                    </p>
                  </div>

                  <Link
                    href={`/interview/${report.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#B45309] px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
                  >
                    <Video className="h-3.5 w-3.5" />
                    Open Room &amp; Feedback
                  </Link>
                </div>
              </CardHeader>

              <CardContent className="grid gap-4 border-t border-[#E2E8F0] pt-4 lg:grid-cols-2">
                {/* Observable Events Column */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
                      <ShieldAlert className="h-3.5 w-3.5 text-[#0F766E]" />
                      Observable Event Timeline ({report.events.length})
                    </h3>
                  </div>

                  {report.consent?.accommodation_notes && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
                      <strong>Candidate Accommodation Note:</strong>{" "}
                      {report.consent.accommodation_notes}
                    </div>
                  )}

                  {report.events.length === 0 ? (
                    <p className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-slate-500">
                      No observable interruption or visibility events logged.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {report.events.map((ev) => (
                        <li
                          key={ev.id}
                          className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#0F172A]">
                              {INTEGRITY_EVENT_LABELS[ev.event_type]}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                              <Clock className="h-3 w-3" />
                              {new Date(ev.occurred_at).toLocaleTimeString()}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-600">
                            {INTEGRITY_EVENT_GUIDANCE[ev.event_type]}
                            {ev.duration_seconds
                              ? ` (~${ev.duration_seconds}s)`
                              : ""}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Evaluation Summary Column */}
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Interviewer Evaluation
                  </h3>

                  {!report.feedback ? (
                    <p className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-slate-500">
                      Evaluation feedback has not been submitted yet. Open the interview room to submit structured scores and remarks.
                    </p>
                  ) : (
                    <div className="space-y-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-slate-700">
                      <div className="flex flex-wrap gap-3 font-medium text-[#0F172A]">
                        <span>
                          Technical: {report.feedback.technical_score ?? "—"}/5
                        </span>
                        <span>
                          Communication:{" "}
                          {report.feedback.communication_score ?? "—"}/5
                        </span>
                        <span>
                          Problem Solving:{" "}
                          {report.feedback.problem_solving_score ?? "—"}/5
                        </span>
                      </div>
                      {report.feedback.strengths && (
                        <p>
                          <strong>Strengths:</strong> {report.feedback.strengths}
                        </p>
                      )}
                      {report.feedback.areas_for_improvement && (
                        <p>
                          <strong>Areas for Improvement:</strong>{" "}
                          {report.feedback.areas_for_improvement}
                        </p>
                      )}
                      {report.feedback.internal_remarks && (
                        <p>
                          <strong>Internal Remarks:</strong>{" "}
                          {report.feedback.internal_remarks}
                        </p>
                      )}
                      <p className="text-[11px] text-slate-500">
                        {report.feedback.share_with_student
                          ? "Shared with candidate"
                          : "Internal only"}
                        {report.feedback.suggested_learning_topics.length > 0
                          ? ` · Suggested topics: ${report.feedback.suggested_learning_topics.join(", ")}`
                          : ""}
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
