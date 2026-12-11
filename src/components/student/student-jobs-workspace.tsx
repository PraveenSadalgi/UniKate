"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  BookmarkCheck,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Compass,
  Filter,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  Users,
  X,
  XCircle,
} from "lucide-react";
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
}: {
  title: string;
  description: string;
  initialJobs: RecommendedJobView[];
  vaultDocuments: DocumentRow[];
  savedOnly?: boolean;
}) {
  const router = useRouter();
  const [jobs, setJobs] = useState(initialJobs);
  const [search, setSearch] = useState("");
  const [employmentFilter, setEmploymentFilter] = useState("all");
  const [workplaceFilter, setWorkplaceFilter] = useState("all");
  const [eligibleOnly, setEligibleOnly] = useState(false);

  // Apply modal state
  const [applyingJob, setApplyingJob] = useState<RecommendedJobView | null>(null);
  const [selectedResumeId, setSelectedResumeId] = useState<string>(
    () => vaultDocuments.find((d) => d.category === "resume")?.id ?? ""
  );
  const [supportingDocIds, setSupportingDocIds] = useState<Record<string, boolean>>({});
  const [coverLetter, setCoverLetter] = useState("");
  const [newResumeFile, setNewResumeFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const resumes = useMemo(
    () => vaultDocuments.filter((d) => d.category === "resume"),
    [vaultDocuments]
  );
  const supportingDocs = useMemo(
    () => vaultDocuments.filter((d) => d.category !== "resume"),
    [vaultDocuments]
  );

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
  const savedCount = jobs.filter((job) => job.isSaved).length;
  const hasActiveFilters =
    search.trim().length > 0 ||
    employmentFilter !== "all" ||
    workplaceFilter !== "all" ||
    eligibleOnly;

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
    setSubmitting(true);
    setFeedback(null);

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
          setFeedback({
            ok: false,
            msg: upJson.error ?? "Resume upload failed.",
          });
          setSubmitting(false);
          return;
        }
        finalResumeId = upJson.document.id;
      }

      const chosenSupporting = Object.entries(supportingDocIds)
        .filter(([, checked]) => checked)
        .map(([id]) => id);

      const res = await fetch("/api/student/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: applyingJob.job.id,
          resumeDocumentId: finalResumeId,
          supportingDocumentIds: chosenSupporting,
          coverLetter,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ ok: false, msg: json.error ?? "Application failed." });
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
    <div
      className={
        savedOnly
          ? "saved-jobs-workspace soft-dashboard space-y-6 rounded-2xl border p-4 sm:p-6"
          : "space-y-6"
      }
    >
      <PageHeader
        title={title}
        description={
          savedOnly
            ? "Keep the roles you're interested in together. Compare your fit and come back when you're ready."
            : description
        }
        actions={
          <Link
            href="/student/applications"
            className="soft-action inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold text-[#1F2937]"
          >
            My Applications
          </Link>
        }
      />

      {savedOnly ? (
        <section
          aria-label="Saved jobs summary"
          className="soft-surface flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#DCE8FC] text-[#2563EB]">
              <BookmarkCheck aria-hidden="true" className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[#1F2937]">
                {savedCount} {savedCount === 1 ? "role saved" : "roles saved"}
              </p>
              <p className="mt-1 text-xs leading-5 text-[#4B5563]">
                Your shortlist is private. Save a role from opportunities to keep it here.
              </p>
            </div>
          </div>
          <Link
            href="/student/jobs"
            className="soft-action inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-[#2563EB]"
          >
            <Compass aria-hidden="true" className="h-4 w-4" />
            Explore opportunities
          </Link>
        </section>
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

      {/* Search & Filters */}
      <section
        aria-label="Search and filter jobs"
        className={`flex flex-wrap items-center gap-3 ${
          savedOnly ? "soft-well rounded-2xl p-4 sm:p-5" : ""
        }`}
      >
        {savedOnly ? (
          <div className="flex w-full items-center gap-2 text-sm font-semibold text-[#1F2937]">
            <Filter aria-hidden="true" className="h-4 w-4 text-[#2563EB]" />
            Refine your shortlist
          </div>
        ) : null}
        <div className="relative min-w-[240px] flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            aria-label={savedOnly ? "Search saved jobs" : "Search recommended jobs"}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={savedOnly ? "Search saved roles, companies, or skills" : "Search by role, company, location, or skill..."}
            className={`pl-9 ${
              savedOnly
                ? "rounded-xl border-[#D1D9E6] shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2"
                : ""
            }`}
          />
        </div>

        <select
          aria-label="Filter by employment type"
          value={employmentFilter}
          onChange={(e) => setEmploymentFilter(e.target.value)}
          className="h-10 rounded-xl border border-[#D1D9E6] bg-white px-3 text-sm text-[#1F2937] shadow-sm transition-shadow duration-250 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2"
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
          className="h-10 rounded-xl border border-[#D1D9E6] bg-white px-3 text-sm text-[#1F2937] shadow-sm transition-shadow duration-250 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2"
        >
          <option value="all">All workplaces</option>
          <option value="remote">Remote</option>
          <option value="hybrid">Hybrid</option>
          <option value="on_site">On-site</option>
        </select>

        <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#D1D9E6] bg-white px-3 text-sm text-[#1F2937] shadow-sm">
          <input
            type="checkbox"
            checked={eligibleOnly}
            onChange={(e) => setEligibleOnly(e.target.checked)}
            className="accent-[#2563EB]"
          />
          Eligible only
        </label>
        {savedOnly && hasActiveFilters ? (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setEmploymentFilter("all");
              setWorkplaceFilter("all");
              setEligibleOnly(false);
            }}
            className="soft-focus inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-[#2563EB] hover:bg-white/70"
          >
            <X className="h-3.5 w-3.5" />
            Clear filters
          </button>
        ) : null}
        {savedOnly ? (
          <p className="w-full text-xs text-[#4B5563]" aria-live="polite">
            Showing {filtered.length} of {savedCount} saved {savedCount === 1 ? "role" : "roles"}
          </p>
        ) : null}
      </section>

      {/* Job Cards */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Compass}
          title={
            savedOnly
              ? savedCount === 0
                ? "No saved jobs yet"
                : "No roles match these filters"
              : "No matching jobs found"
          }
          description={
            savedOnly
              ? savedCount === 0
                ? "Bookmark interesting jobs from Recommended Jobs to keep track of them here."
                : "Try changing or clearing your filters to see more of your saved roles."
              : "Try adjusting your search filters or check back as companies publish new roles."
          }
          actionLabel={savedOnly && savedCount === 0 ? "Browse Recommended Jobs" : undefined}
          actionHref={savedOnly ? "/student/jobs" : undefined}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const c = item.compatibility;
            const matchBreakdown = (
              <div className="space-y-2 rounded-xl border border-[#D1D9E6] bg-[#F8FAFC] p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-[#1F2937]">
                    {c.explanation.summary}
                  </p>
                  <span className="text-[11px] text-[#4B5563]">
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
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="font-medium text-amber-800">Missing skills:</span>
                    {c.missingSkills.map((sk) => (
                      <Link
                        key={sk}
                        href={`/student/learning?skill=${encodeURIComponent(sk)}&jobId=${item.job.id}`}
                        className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-semibold text-[#2563EB] transition-colors hover:bg-blue-100"
                      >
                        <Sparkles className="h-3 w-3" />
                        Learn {sk} with AI
                      </Link>
                    ))}
                  </div>
                ) : null}

                <p className="text-[11px] text-[#4B5563]">
                  {c.explanation.disclaimer}
                </p>
              </div>
            );
            return (
              <Card
                key={item.job.id}
                className={savedOnly ? "soft-surface border-0" : undefined}
              >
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
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-bold leading-snug text-[#1F2937]">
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
                        <p className="text-sm font-medium text-[#1F2937]">
                          {item.company.name}
                          {item.company.industry ? ` · ${item.company.industry}` : ""}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#4B5563]">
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
                    <div className="flex w-full flex-col items-start gap-2.5 lg:w-auto lg:items-end">
                      <div className="w-full min-w-[200px] space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-[#4B5563]">Profile alignment</span>
                          <span className="text-[#2563EB]">{c.totalScore}%</span>
                        </div>
                        <Progress value={c.totalScore} soft={savedOnly} />
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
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
                            onClick={() => setApplyingJob(item)}
                          >
                            Apply Now
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="text-sm leading-6 text-[#4B5563] line-clamp-2">
                    {item.job.description}
                  </p>

                  {savedOnly ? (
                    <details className="soft-well rounded-xl p-3.5">
                      <summary className="soft-focus flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg text-sm font-semibold text-[#1F2937] [&::-webkit-details-marker]:hidden">
                        <span>{c.explanation.summary}</span>
                        <span className="flex shrink-0 items-center gap-1.5 text-xs text-[#2563EB]">
                          Match details
                          <ChevronDown className="h-4 w-4" />
                        </span>
                      </summary>
                      <div className="mt-3">{matchBreakdown}</div>
                    </details>
                  ) : (
                    matchBreakdown
                  )}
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
              <div className="space-y-1.5">
                <Label htmlFor="resumeSelect">Select resume from Academic Vault</Label>
                <select
                  id="resumeSelect"
                  value={selectedResumeId}
                  onChange={(e) => setSelectedResumeId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                >
                  <option value="">No existing resume selected</option>
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title} ({r.file_name})
                    </option>
                  ))}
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
                  <Label>Grant access to supporting documents (optional)</Label>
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
                        <span>{doc.title}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="coverLetter">Cover letter (optional)</Label>
                <Textarea
                  id="coverLetter"
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  placeholder="Share why you are excited about this role and highlight relevant projects..."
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
    </div>
  );
}
