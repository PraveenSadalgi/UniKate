"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, FileCheck, MapPin } from "lucide-react";
import type { StudentApplicationItem } from "@/lib/data/student-jobs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/dashboard-primitives";

const TIMELINE_STEPS = [
  { key: "applied", label: "Applied" },
  { key: "under_review", label: "Under Review" },
  { key: "shortlisted", label: "Shortlisted" },
  { key: "interview_scheduled", label: "Interview Scheduled" },
  { key: "interviewing", label: "Interviewing" },
  { key: "selected", label: "Selected" },
];

export function StudentApplicationsWorkspace({
  applications,
}: {
  applications: StudentApplicationItem[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");

  async function handleWithdraw(id: string) {
    setBusyId(id);
    setFeedback("");
    try {
      const res = await fetch(`/api/student/applications/${id}`, {
        method: "PATCH",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback(json.error ?? "Unable to withdraw application.");
      } else {
        setFeedback("Application withdrawn.");
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Applications"
        description="Track real-time application progress across every stage of recruitment."
      />

      {feedback ? (
        <div className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm text-[#0F172A]">
          {feedback}
        </div>
      ) : null}

      {applications.length === 0 ? (
        <EmptyState
          icon={FileCheck}
          title="No applications submitted yet"
          description="Explore recommended jobs, check eligibility, and apply using your Academic Vault resume."
          actionLabel="Explore Recommended Jobs"
          actionHref="/student/jobs"
        />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const activeIdx = TIMELINE_STEPS.findIndex((s) => s.key === app.status);
            const terminalNegative =
              app.status === "rejected" || app.status === "withdrawn";

            return (
              <Card key={app.id}>
                <CardContent className="space-y-4 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-[#0F172A]">
                          {app.jobTitle}
                        </h3>
                        <Badge
                          variant={
                            app.status === "selected"
                              ? "success"
                              : terminalNegative
                                ? "destructive"
                                : "default"
                          }
                        >
                          {app.status.replace("_", " ")}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {app.companyName}
                        {app.location ? (
                          <span className="ml-2 inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {app.location}
                          </span>
                        ) : null}
                        {app.resumeTitle ? ` · Resume: ${app.resumeTitle}` : ""}
                      </p>
                    </div>

                    {!terminalNegative && app.status !== "selected" ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyId === app.id}
                        onClick={() => handleWithdraw(app.id)}
                      >
                        Withdraw
                      </Button>
                    ) : null}
                  </div>

                  {/* Visual Progress Timeline */}
                  {!terminalNegative ? (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
                      {TIMELINE_STEPS.map((step, idx) => {
                        const reached = activeIdx >= idx;
                        return (
                          <div
                            key={step.key}
                            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium ${
                              reached
                                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                : "border-[#E2E8F0] bg-[#F8FAFC] text-slate-400"
                            }`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{step.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  ) : null}

                  {app.history.length > 0 ? (
                    <div className="border-t border-[#E2E8F0] pt-3">
                      <p className="mb-1.5 text-xs font-semibold uppercase text-slate-500">
                        Timeline Events
                      </p>
                      <ul className="space-y-1 text-xs text-slate-600">
                        {app.history.map((h) => (
                          <li key={h.id}>
                            <span className="font-semibold text-[#0F172A]">
                              {h.to_status.replace("_", " ")}
                            </span>{" "}
                            · {new Date(h.created_at).toLocaleString()}
                            {h.note ? ` — ${h.note}` : ""}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
