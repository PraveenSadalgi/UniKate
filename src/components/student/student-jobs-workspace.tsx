"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  BookmarkCheck,
  Bot,
  Briefcase,
  CheckCircle2,
  Compass,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { MockInterviewModal } from "@/components/student/mock-interview-modal";
import type { RecommendedJobView } from "@/lib/data/student-jobs";
import type { DocumentRow } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label, Progress, Textarea } from "@/components/ui/form-primitives";
import { EmptyState, PageHeader } from "@/components/ui/dashboard-primitives";

export function StudentJobsWorkspace({
  title,
  description,
  initialJobs,
  vaultDocuments,
  savedOnly = false,
  initialSearch = "",
}: {
  title: string;
  description: string;
  initialJobs: RecommendedJobView[];
  vaultDocuments: DocumentRow[];
  savedOnly?: boolean;
  initialSearch?: string;
}) {
  const router = useRouter();
  const [jobs, setJobs] = useState(initialJobs);
  const [search, setSearch] = useState(initialSearch);
  const [employmentFilter, setEmploymentFilter] = useState("all");
  const [workplaceFilter, setWorkplaceFilter] = useState("all");
  const [eligibleOnly, setEligibleOnly] = useState(false);

  // Apply & Mock Interview modal state
  const [uploadedDocs, setUploadedDocs] = useState<DocumentRow[]>([]);
  const vaultDocs = useMemo(() => {
    const seen = new Set<string>();
    return [...uploadedDocs, ...vaultDocuments].filter((doc) => {
      if (seen.has(doc.id)) return false;
      seen.add(doc.id);
      return true;
    });
  }, [uploadedDocs, vaultDocuments]);

  const [applyingJob, setApplyingJob] = useState<RecommendedJobView | null>(null);
  const [mockInterviewJob, setMockInterviewJob] = useState<RecommendedJobView | null>(null);
  const [selectedResumeId, setSelectedResumeId] = useState<string>(
    () => vaultDocuments.find((d) => d.category === "resume")?.id ?? vaultDocuments[0]?.id ?? ""
  );
  const [supportingDocIds, setSupportingDocIds] = useState<Record<string, boolean>>({});
  const [coverLetter, setCoverLetter] = useState("");
  const [newResumeFile, setNewResumeFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const resumes = useMemo(
    () => vaultDocs.filter((d) => d.category === "resume"),
    [vaultDocs]
  );
  const otherSelectableResumeDocs = useMemo(
    () =>
      vaultDocs.filter(
        (d) =>
          d.category !== "resume" &&
          (d.mime_type === "application/pdf" || d.mime_type.includes("word"))
      ),
    [vaultDocs]
  );
  const supportingDocs = useMemo(
    () => vaultDocs.filter((d) => d.id !== selectedResumeId),
    [vaultDocs, selectedResumeId]
  );

  function openApplyModal(item: RecommendedJobView) {
    const defaultResume =
      vaultDocs.find((d) => d.category === "resume")?.id ??
      otherSelectableResumeDocs[0]?.id ??
      "";
    const defaultSupporting: Record<string, boolean> = {};
    for (const doc of vaultDocs) {
      if (doc.id !== defaultResume) {
        defaultSupporting[doc.id] = true;
      }
    }
    setSelectedResumeId(defaultResume);
    setSupportingDocIds(defaultSupporting);
    setNewResumeFile(null);
    setCoverLetter("");
    setModalError(null);
    setApplyingJob(item);
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((item) => {
      if (savedOnly && !item.isSaved) return false;
      if (eligibleOnly && !item.compatibility.isEligible) return false;
      if (employmentFilter !== "all" && item.job.employment_type !== employmentFilter) {
        return false;
      }
      if (workplaceFilter !== "all" && item.job.workplace_type !== workplaceFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.job.title.toLowerCase().includes(q) ||
        item.company.name.toLowerCase().includes(q) ||
        item.job.location.toLowerCase().includes(q) ||
        item.requiredSkills.some((s) => s.skillName.toLowerCase().includes(q))
      );
    });
  }, [jobs, savedOnly, eligibleOnly, employmentFilter, workplaceFilter, search]);

  async function handleToggleSave(jobId: string, currentlySaved: boolean) {
    setJobs((prev) =>
      prev.map((j) =>
        j.job.id === jobId ? { ...j, isSaved: !currentlySaved } : j
      )
    );
    const res = await fetch("/api/student/saved-jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId, save: !currentlySaved }),
    });
    if (!res.ok) {
      setJobs((prev) =>
        prev.map((j) =>
          j.job.id === jobId ? { ...j, isSaved: currentlySaved } : j
        )
      );
    } else {
      router.refresh();
    }
  }

  async function handleSubmitApplication(e: React.FormEvent) {
    e.preventDefault();
    if (!applyingJob) return;

    setModalError(null);
    setFeedback(null);

    if (!selectedResumeId && !newResumeFile) {
      setModalError(
        "Please select a pre-stored resume from your Academic Vault or upload a resume file."
      );
      return;
    }

    const trimmedCoverLetter = coverLetter.trim();
    if (trimmedCoverLetter.length < 10) {
      setModalError(
        "Please write a cover letter (at least 10 characters) explaining your fit for this role."
      );
      return;
    }

    setSubmitting(true);

    try {
      let finalResumeId: string | null = selectedResumeId || null;

      if (newResumeFile) {
        const fd = new FormData();
        fd.append("file", newResumeFile);
        fd.append("category", "resume");
        fd.append("title", newResumeFile.name.replace(/\.[^.]+$/, ""));
        const upRes = await fetch("/api/documents", { method: "POST", body: fd });
        const upJson = (await upRes.json()) as {
          document?: DocumentRow;
          error?: string;
        };
        if (!upRes.ok || !upJson.document) {
          setModalError(upJson.error ?? "Resume upload failed.");
          setSubmitting(false);
          return;
        }
        finalResumeId = upJson.document.id;
        setUploadedDocs((prev) => [upJson.document!, ...prev]);
        setSelectedResumeId(upJson.document.id);
      }

      const chosenSupporting = Object.entries(supportingDocIds)
        .filter(([id, checked]) => checked && id !== finalResumeId)
        .map(([id]) => id);

      const res = await fetch("/api/student/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: applyingJob.job.id,
          resumeDocumentId: finalResumeId,
          supportingDocumentIds: chosenSupporting,
          coverLetter: trimmedCoverLetter,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setModalError(json.error ?? "Application failed.");
      } else {
        setJobs((prev) =>
          prev.map((j) =>
            j.job.id === applyingJob.job.id
              ? { ...j, existingApplicationStatus: "applied" }
              : j
          )
        );
        setApplyingJob(null);
        setCoverLetter("");
        setNewResumeFile(null);
        setModalError(null);
        setFeedback({
          ok: true,
          msg: `Application submitted for ${applyingJob.job.title}.`,
        });
        router.refresh();
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        actions={
          <Link
            href="/student/applications"
            className="inline-flex items-center rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] hover:bg-slate-50"
          >
            My Applications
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

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by role, company, location, or skill..."
            className="pl-9"
          />
        </div>

        <select
          aria-label="Filter by employment type"
          value={employmentFilter}
          onChange={(e) => setEmploymentFilter(e.target.value)}
          className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
        >
          <option value="all">All types</option>
          <option value="full_time">Full Time</option>
          <option value="internship">Internship</option>
          <option value="part_time">Part Time</option>
          <option value="contract">Contract</option>
        </select>

        <select
          aria-label="Filter by workplace type"
          value={workplaceFilter}
          onChange={(e) => setWorkplaceFilter(e.target.value)}
          className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
        >
          <option value="all">All workplaces</option>
          <option value="remote">Remote</option>
          <option value="hybrid">Hybrid</option>
          <option value="on_site">On-site</option>
        </select>

        <label className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]">
          <input
            type="checkbox"
            checked={eligibleOnly}
            onChange={(e) => setEligibleOnly(e.target.checked)}
            className="accent-[#2563EB]"
          />
          Eligible only
        </label>
      </div>

      {/* Job Cards */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Compass}
          title={savedOnly ? "No saved jobs yet" : "No matching jobs found"}
          description={
            savedOnly
              ? "Bookmark interesting jobs from Recommended Jobs to keep track of them here."
              : "Try adjusting your search filters or check back as companies publish new roles."
          }
          actionLabel={savedOnly ? "Browse Recommended Jobs" : undefined}
          actionHref={savedOnly ? "/student/jobs" : undefined}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const c = item.compatibility;
            return (
              <Card
                key={item.job.id}
                className="overflow-hidden border-indigo-100/90 transition-all hover:border-indigo-200 hover:shadow-md"
              >
                <div
                  className={`h-1 w-full bg-gradient-to-r ${
                    c.isEligible
                      ? "from-[#2563EB] via-[#4F46E5] to-amber-500"
                      : "from-slate-300 to-slate-400"
                  }`}
                />
                <CardContent className="space-y-4 p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex items-start gap-3.5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#EFF6FF] text-[#2563EB]">
                        {item.company.logo_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.company.logo_url}
                            alt={item.company.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Briefcase className="h-5 w-5" />
                        )}
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-bold text-[#0F172A]">
                            {item.job.title}
                          </h3>
                          {c.isEligible ? (
                            <Badge variant="success">
                              <CheckCircle2 className="h-3 w-3" />
                              Eligible
                            </Badge>
                          ) : (
                            <Badge variant="destructive">
                              <XCircle className="h-3 w-3" />
                              Eligibility gap
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm font-medium text-slate-700">
                          {item.company.name}
                          {item.company.industry ? ` · ${item.company.industry}` : ""}
                        </p>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {item.job.location} ({item.job.workplace_type.replace("_", " ")})
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3.5 w-3.5" />
                            {item.job.vacancies} vacancies
                          </span>
                          {item.job.salary_min || item.job.salary_max ? (
                            <span>
                              {item.job.salary_currency}{" "}
                              {item.job.salary_min?.toLocaleString() ?? "0"} –{" "}
                              {item.job.salary_max?.toLocaleString() ?? "Negotiable"}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    {/* Compatibility & Actions */}
                    <div className="flex flex-col items-start gap-2.5 lg:items-end">
                      <div className="w-full min-w-[200px] space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-slate-600">Profile Alignment</span>
                          <span className="text-[#2563EB]">{c.totalScore}%</span>
                        </div>
                        <Progress value={c.totalScore} />
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setMockInterviewJob(item)}
                        >
                          <Bot className="h-3.5 w-3.5 text-[#2563EB]" />
                          Practice Mock Interview
                        </Button>

                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleToggleSave(item.job.id, item.isSaved)}
                        >
                          {item.isSaved ? (
                            <>
                              <BookmarkCheck className="h-3.5 w-3.5 text-[#2563EB]" />
                              Saved
                            </>
                          ) : (
                            <>
                              <Bookmark className="h-3.5 w-3.5" />
                              Save
                            </>
                          )}
                        </Button>

                        {item.existingApplicationStatus ? (
                          <Badge variant="navy">
                            Applied ({item.existingApplicationStatus.replace("_", " ")})
                          </Badge>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            disabled={!c.isEligible}
                            onClick={() => openApplyModal(item)}
                          >
                            Apply Now
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 line-clamp-2">
                    {item.job.description}
                  </p>

                  {/* Explainable Breakdown */}
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-[#0F172A]">
                        {c.explanation.summary}
                      </p>
                      <span className="text-[11px] text-slate-500">
                        Skills {c.technicalSkillScore}/40 · Edu {c.educationScore}/25 · Proj/Resume{" "}
                        {c.projectResumeScore}/20 · Certs {c.certificationScore}/10 · Interest{" "}
                        {c.careerInterestScore}/5
                      </span>
                    </div>

                    {!c.isEligible && c.eligibilityFailures.length > 0 ? (
                      <p className="text-red-700">
                        Eligibility notes: {c.eligibilityFailures.join(" ")}
                      </p>
                    ) : null}

                    {c.matchedSkills.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-medium text-emerald-700">Matched:</span>
                        {c.matchedSkills.map((sk) => (
                          <Badge key={sk} variant="success">
                            {sk}
                          </Badge>
                        ))}
                      </div>
                    ) : null}

                    {c.missingSkills.length > 0 ? (
                      <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50/70 p-3 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-amber-900">
                            Skill-Gap Learning Path ({c.missingSkills.length} topic
                            {c.missingSkills.length === 1 ? "" : "s"} to unlock up to +
                            {Math.max(0, 40 - c.technicalSkillScore)} skill pts)
                          </span>
                          <span className="text-[11px] text-amber-800">
                            Learn &amp; quiz each gap in AI Studio
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {c.missingSkills.map((sk, idx) => (
                            <Link
                              key={sk}
                              href={`/student/learning?skill=${encodeURIComponent(sk)}&jobId=${item.job.id}`}
                              className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#2563EB] transition-colors hover:bg-[#EFF6FF]"
                            >
                              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-blue-100 text-[10px] font-bold text-[#2563EB]">
                                {idx + 1}
                              </span>
                              <Sparkles className="h-3 w-3" />
                              Learn {sk}
                            </Link>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    <p className="text-[11px] text-slate-400">
                      {c.explanation.disclaimer}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Apply Modal */}
      {applyingJob ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#0F172A]">
                  Apply to {applyingJob.job.title}
                </h3>
                <p className="text-xs text-slate-500">{applyingJob.company.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setApplyingJob(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitApplication} className="mt-4 space-y-4">
              {modalError ? (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {modalError}
                </div>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="resumeSelect">
                  Select resume from Academic Vault <span className="text-red-500">*</span>
                </Label>
                <select
                  id="resumeSelect"
                  value={selectedResumeId}
                  onChange={(e) => setSelectedResumeId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                >
                  <option value="">
                    {resumes.length === 0 && otherSelectableResumeDocs.length === 0
                      ? "No pre-stored resume found — upload one below"
                      : "Choose a pre-stored document..."}
                  </option>
                  {resumes.length > 0 ? (
                    <optgroup label="Resumes in Academic Vault">
                      {resumes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title} ({r.file_name})
                        </option>
                      ))}
                    </optgroup>
                  ) : null}
                  {otherSelectableResumeDocs.length > 0 ? (
                    <optgroup label="Other Pre-Stored Vault Documents (PDF / DOCX)">
                      {otherSelectableResumeDocs.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.title} ({d.file_name})
                        </option>
                      ))}
                    </optgroup>
                  ) : null}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="newResumeFile">Or upload a new resume (PDF/DOCX)</Label>
                <input
                  id="newResumeFile"
                  type="file"
                  accept="application/pdf,.doc,.docx"
                  onChange={(e) => setNewResumeFile(e.target.files?.[0] ?? null)}
                  className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border file:border-[#E2E8F0] file:bg-[#F8FAFC] file:px-3 file:py-1.5 file:text-xs file:font-semibold"
                />
              </div>

              {supportingDocs.length > 0 ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label>
                      Pre-stored Vault supporting documents ({" "}
                      {
                        supportingDocs.filter((d) => Boolean(supportingDocIds[d.id]))
                          .length
                      }
                      /{supportingDocs.length} selected)
                    </Label>
                    <button
                      type="button"
                      onClick={() => {
                        const allSelected = supportingDocs.every((d) =>
                          Boolean(supportingDocIds[d.id])
                        );
                        const next: Record<string, boolean> = {};
                        for (const d of supportingDocs) {
                          next[d.id] = !allSelected;
                        }
                        setSupportingDocIds(next);
                      }}
                      className="text-xs font-semibold text-[#2563EB] hover:underline"
                    >
                      {supportingDocs.every((d) => Boolean(supportingDocIds[d.id]))
                        ? "Clear all"
                        : "Select all"}
                    </button>
                  </div>
                  <div className="max-h-36 space-y-1.5 overflow-y-auto rounded-lg border border-[#E2E8F0] p-2.5">
                    {supportingDocs.map((doc) => (
                      <label
                        key={doc.id}
                        className="flex items-center gap-2 text-xs text-[#0F172A]"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(supportingDocIds[doc.id])}
                          onChange={(e) =>
                            setSupportingDocIds((prev) => ({
                              ...prev,
                              [doc.id]: e.target.checked,
                            }))
                          }
                          className="accent-[#2563EB]"
                        />
                        <span>
                          {doc.title}{" "}
                          <span className="text-slate-400">({doc.category.replace(/_/g, " ")})</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="coverLetter">
                  Cover letter <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  id="coverLetter"
                  required
                  minLength={10}
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  placeholder="Share why you are excited about this role and highlight relevant projects (min 10 characters)..."
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={submitting}
                  onClick={() => setApplyingJob(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    "Submit Application"
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {mockInterviewJob ? (
        <MockInterviewModal
          jobId={mockInterviewJob.job.id}
          jobTitle={mockInterviewJob.job.title}
          companyName={mockInterviewJob.company.name}
          onClose={() => setMockInterviewJob(null)}
        />
      ) : null}
    </div>
  );
}
