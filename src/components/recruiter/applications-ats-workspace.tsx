"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ClipboardList,
  Columns3,
  Eye,
  FileLock2,
  Search,
  Table2,
} from "lucide-react";
import { updateApplicationStatusAction } from "@/lib/actions/recruiter";
import type { RecruiterApplicationView } from "@/lib/data/recruiter";
import { DOCUMENT_CATEGORIES } from "@/lib/validation/student";
import type { ApplicationStatus } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/form-primitives";
import { EmptyState, PageHeader } from "@/components/ui/dashboard-primitives";

const PIPELINE_COLUMNS: Array<{ status: ApplicationStatus; label: string }> = [
  { status: "applied", label: "Applied" },
  { status: "under_review", label: "Under Review" },
  { status: "shortlisted", label: "Shortlisted" },
  { status: "interview_scheduled", label: "Interview Scheduled" },
  { status: "interviewing", label: "Interviewing" },
  { status: "selected", label: "Selected" },
  { status: "rejected", label: "Rejected" },
];

export function ApplicationsAtsWorkspace({
  companyId,
  canManage,
  applications,
}: {
  companyId: string;
  canManage: boolean;
  applications: RecruiterApplicationView[];
}) {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<"table" | "kanban">("table");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedApp, setSelectedApp] = useState<RecruiterApplicationView | null>(
    null
  );
  const [remarksInput, setRemarksInput] = useState("");
  const [noteInput, setNoteInput] = useState("");
  const [docRequestCategory, setDocRequestCategory] = useState("semester_marksheet");
  const [docRequestPurpose, setDocRequestPurpose] = useState("");
  const [feedback, setFeedback] = useState("");
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((a) => {
      const statusOk = statusFilter === "all" || a.status === statusFilter;
      const qOk =
        !q ||
        a.studentName.toLowerCase().includes(q) ||
        a.jobTitle.toLowerCase().includes(q) ||
        a.skills.some((s) => s.toLowerCase().includes(q));
      return statusOk && qOk;
    });
  }, [applications, search, statusFilter]);

  function openInspector(app: RecruiterApplicationView) {
    setSelectedApp(app);
    setRemarksInput(app.internal_remarks ?? "");
    setNoteInput("");
    setFeedback("");
  }

  function handleStatusChange(appId: string, nextStatus: ApplicationStatus) {
    setFeedback("");
    startTransition(async () => {
      const res = await updateApplicationStatusAction(companyId, appId, {
        status: nextStatus,
        internalRemarks:
          selectedApp?.id === appId ? remarksInput : undefined,
        note: selectedApp?.id === appId ? noteInput : undefined,
      });
      setFeedback(res.message);
      router.refresh();
    });
  }

  async function handleRequestDocument(app: RecruiterApplicationView) {
    if (!docRequestPurpose.trim()) {
      setFeedback("Enter a clear purpose before requesting student document access.");
      return;
    }
    setFeedback("");
    const res = await fetch("/api/recruiter/document-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentId: app.student_id,
        applicationId: app.id,
        requestedCategory: docRequestCategory,
        purpose: docRequestPurpose.trim(),
        expiresInDays: 14,
      }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setFeedback(json.error ?? "Failed to send document request.");
    } else {
      setDocRequestPurpose("");
      setFeedback("Document access request sent to candidate.");
      router.refresh();
    }
  }

  async function openConsentedDocument(documentId: string) {
    setFeedback("");
    const res = await fetch(`/api/documents/${documentId}/signed-url`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "preview" }),
    });
    const json = (await res.json()) as { signedUrl?: string; error?: string };
    if (!res.ok || !json.signedUrl) {
      setFeedback(json.error ?? "Unable to preview document.");
      return;
    }
    window.open(json.signedUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Applicant Tracking (ATS)"
        description="Review applications, inspect compatibility and consented documents, and advance candidates fairly."
        actions={
          <div className="flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white p-1">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                viewMode === "table"
                  ? "bg-[#2563EB] text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold ${
                viewMode === "kanban"
                  ? "bg-[#2563EB] text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" />
              Kanban
            </button>
          </div>
        }
      />

      {feedback ? (
        <div className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm text-[#0F172A]">
          {feedback}
        </div>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by candidate name, job title, or skill..."
            className="pl-9"
          />
        </div>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
        >
          <option value="all">All statuses</option>
          {PIPELINE_COLUMNS.map((c) => (
            <option key={c.status} value={c.status}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No applications match your filters"
          description="Applications submitted by students to your published job postings will appear here."
        />
      ) : viewMode === "table" ? (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Candidate</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Academics</th>
                  <th className="px-4 py-3">Compatibility</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filtered.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0F172A]">{app.studentName}</p>
                      <p className="text-xs text-slate-500">{app.studentEmail}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{app.jobTitle}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {[app.degree, app.cgpa ? `CGPA ${app.cgpa}` : null]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </td>
                    <td className="px-4 py-3">
                      {app.compatibilityScore !== null ? (
                        <Badge>{app.compatibilityScore}%</Badge>
                      ) : (
                        <span className="text-xs text-slate-400">Pending</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {canManage ? (
                        <select
                          aria-label={`Status for ${app.studentName}`}
                          value={app.status}
                          disabled={isPending}
                          onChange={(e) =>
                            handleStatusChange(
                              app.id,
                              e.target.value as ApplicationStatus
                            )
                          }
                          className="h-8 rounded-md border border-[#E2E8F0] bg-white px-2 text-xs"
                        >
                          {PIPELINE_COLUMNS.map((c) => (
                            <option key={c.status} value={c.status}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <Badge>{app.status.replace("_", " ")}</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openInspector(app)}
                      >
                        Inspect
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-4">
          {PIPELINE_COLUMNS.map((col) => {
            const colApps = filtered.filter((a) => a.status === col.status);
            return (
              <div
                key={col.status}
                className="flex flex-col rounded-xl border border-[#E2E8F0] bg-white p-3"
              >
                <div className="mb-3 flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                  <span className="text-xs font-bold uppercase text-[#0F172A]">
                    {col.label}
                  </span>
                  <Badge variant="neutral">{colApps.length}</Badge>
                </div>
                <div className="space-y-2.5">
                  {colApps.map((app) => (
                    <div
                      key={app.id}
                      className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                    >
                      <p className="text-sm font-semibold text-[#0F172A]">
                        {app.studentName}
                      </p>
                      <p className="text-xs text-slate-500">{app.jobTitle}</p>
                      <div className="mt-2 flex items-center justify-between">
                        {app.compatibilityScore !== null ? (
                          <Badge>{app.compatibilityScore}%</Badge>
                        ) : (
                          <span />
                        )}
                        <button
                          type="button"
                          onClick={() => openInspector(app)}
                          className="text-xs font-semibold text-[#2563EB] hover:underline"
                        >
                          Review
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Candidate Inspector Drawer / Modal */}
      {selectedApp ? (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-[#0F172A]/50">
          <div className="h-full w-full max-w-xl overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#E2E8F0] pb-4">
              <div>
                <h3 className="text-lg font-bold text-[#0F172A]">
                  {selectedApp.studentName}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedApp.jobTitle} · {selectedApp.studentEmail}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setSelectedApp(null)}
              >
                Close
              </Button>
            </div>

            <div className="mt-5 space-y-5 text-sm">
              {selectedApp.compatibilityScore !== null ? (
                <div className="rounded-lg border border-[#E2E8F0] bg-[#EFF6FF] p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase text-[#2563EB]">
                      Deterministic Compatibility Alignment
                    </span>
                    <Badge>{selectedApp.compatibilityScore}%</Badge>
                  </div>
                  {selectedApp.matchedSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      <span className="text-xs font-medium text-emerald-700 mr-1">
                        Matched:
                      </span>
                      {selectedApp.matchedSkills.map((sk) => (
                        <Badge key={sk} variant="success">
                          {sk}
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                  {selectedApp.missingSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      <span className="text-xs font-medium text-amber-800 mr-1">
                        Missing:
                      </span>
                      {selectedApp.missingSkills.map((sk) => (
                        <Badge key={sk} variant="warning">
                          {sk}
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {selectedApp.skills.length > 0 ? (
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase text-slate-500">
                    Skills
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedApp.skills.map((sk) => (
                      <Badge key={sk}>{sk}</Badge>
                    ))}
                  </div>
                </div>
              ) : null}

              {selectedApp.cover_letter ? (
                <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <p className="mb-1 text-xs font-semibold uppercase text-slate-500">
                    Cover Letter
                  </p>
                  <p className="text-xs leading-relaxed text-slate-700">
                    {selectedApp.cover_letter}
                  </p>
                </div>
              ) : null}

              {/* Consented Documents */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <FileLock2 className="h-4 w-4 text-[#2563EB]" />
                    Consented Documents &amp; Access Requests
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {selectedApp.permittedDocuments.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No documents currently shared with your company by this candidate.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {selectedApp.permittedDocuments.map((d) => (
                        <li
                          key={d.documentId}
                          className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs"
                        >
                          <span>{d.title}</span>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => openConsentedDocument(d.documentId)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View (Signed URL)
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {canManage ? (
                    <div className="space-y-2 border-t border-[#E2E8F0] pt-3">
                      <p className="text-xs font-semibold text-[#0F172A]">
                        Request Academic Document Access
                      </p>
                      <select
                        value={docRequestCategory}
                        onChange={(e) => setDocRequestCategory(e.target.value)}
                        className="h-9 w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 text-xs"
                      >
                        {DOCUMENT_CATEGORIES.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <Input
                        value={docRequestPurpose}
                        onChange={(e) => setDocRequestPurpose(e.target.value)}
                        placeholder="Purpose (e.g., Verify degree eligibility for shortlist)"
                        className="h-9 text-xs"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => handleRequestDocument(selectedApp)}
                      >
                        Send Consent Request
                      </Button>
                    </div>
                  ) : null}
                </CardContent>
              </Card>

              {/* Status & Remarks */}
              {canManage ? (
                <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    Internal Remarks &amp; Decision
                  </p>
                  <Textarea
                    value={remarksInput}
                    onChange={(e) => setRemarksInput(e.target.value)}
                    placeholder="Private team notes..."
                  />
                  <Input
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Status history note (optional)"
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="success"
                      disabled={isPending}
                      onClick={() =>
                        handleStatusChange(selectedApp.id, "shortlisted")
                      }
                    >
                      Shortlist
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isPending}
                      onClick={() =>
                        handleStatusChange(selectedApp.id, "under_review")
                      }
                    >
                      Mark Under Review
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      disabled={isPending}
                      onClick={() =>
                        handleStatusChange(selectedApp.id, "rejected")
                      }
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              ) : null}

              {/* History */}
              {selectedApp.statusHistory.length > 0 ? (
                <div className="border-t border-[#E2E8F0] pt-4">
                  <p className="mb-2 text-xs font-semibold uppercase text-slate-500">
                    Status History
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-600">
                    {selectedApp.statusHistory.map((h) => (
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
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
