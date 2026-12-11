"use client";

import { useActionState, useState, useTransition } from "react";
import {
  Briefcase,
  Calendar,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Users,
} from "lucide-react";
import {
  changeJobStatusAction,
  saveJobPostingAction,
  type RecruiterActionResult,
} from "@/lib/actions/recruiter";
import type { CompanyJobView } from "@/lib/data/recruiter";
import type { JobStatus } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/form-primitives";
import { EmptyState, PageHeader } from "@/components/ui/dashboard-primitives";

const INITIAL: RecruiterActionResult = { ok: false, message: "" };

export function JobPostingsWorkspace({
  companyId,
  canManage,
  jobs,
}: {
  companyId: string;
  canManage: boolean;
  jobs: CompanyJobView[];
}) {
  const [showEditor, setShowEditor] = useState(false);
  const [editingJob, setEditingJob] = useState<CompanyJobView | null>(null);
  const [publishNow, setPublishNow] = useState(true);
  const [state, formAction, isSaving] = useActionState(
    saveJobPostingAction,
    INITIAL
  );
  const [statusFeedback, setStatusFeedback] = useState("");
  const [isPending, startTransition] = useTransition();

  function openNewJob() {
    setEditingJob(null);
    setPublishNow(true);
    setShowEditor(true);
  }

  function openEditJob(job: CompanyJobView) {
    setEditingJob(job);
    setPublishNow(job.status === "published");
    setShowEditor(true);
  }

  function handleStatusChange(jobId: string, nextStatus: JobStatus) {
    setStatusFeedback("");
    startTransition(async () => {
      const res = await changeJobStatusAction(companyId, jobId, nextStatus);
      setStatusFeedback(res.message);
    });
  }

  const defaultCourses = editingJob
    ? editingJob.eligibleCourses
        .map((c) => (c.specialization ? `${c.degree}:${c.specialization}` : c.degree))
        .join(", ")
    : "";
  const defaultMandatory = editingJob
    ? editingJob.requiredSkills
        .filter((s) => s.is_mandatory)
        .map((s) => s.skill_name)
        .join(", ")
    : "";
  const defaultPreferred = editingJob
    ? editingJob.requiredSkills
        .filter((s) => !s.is_mandatory)
        .map((s) => s.skill_name)
        .join(", ")
    : "";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job Postings & Campus Drives"
        description="Publish roles with academic eligibility criteria, mandatory skills, and campus drive details."
        actions={
          canManage ? (
            <Button type="button" onClick={openNewJob}>
              <Plus className="h-4 w-4" />
              New Job Posting
            </Button>
          ) : null
        }
      />

      {statusFeedback ? (
        <div className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm text-[#0F172A]">
          {statusFeedback}
        </div>
      ) : null}

      {showEditor && canManage ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>
                {editingJob ? `Edit: ${editingJob.title}` : "Create New Job Posting"}
              </CardTitle>
              <CardDescription>
                Published jobs immediately appear in eligible students&apos; Recommended Jobs feed.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowEditor(false)}
            >
              Close
            </Button>
          </CardHeader>
          <CardContent>
            <form
              key={editingJob?.id ?? "new-job"}
              action={formAction}
              className="space-y-4"
            >
              <input type="hidden" name="companyId" value={companyId} />
              <input type="hidden" name="jobId" value={editingJob?.id ?? ""} />
              <input type="hidden" name="publishNow" value={publishNow ? "true" : "false"} />

              {state.message ? (
                <div
                  role={state.ok ? "status" : "alert"}
                  className={`rounded-lg border px-3.5 py-2.5 text-sm ${
                    state.ok
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-red-200 bg-red-50 text-red-700"
                  }`}
                >
                  {state.message}
                </div>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="title">Job title *</Label>
                  <Input
                    id="title"
                    name="title"
                    required
                    defaultValue={editingJob?.title ?? ""}
                    placeholder="Full-Stack Software Engineer (2027 Batch)"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="employmentType">Employment type</Label>
                  <select
                    id="employmentType"
                    name="employmentType"
                    defaultValue={editingJob?.employment_type ?? "full_time"}
                    className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                  >
                    <option value="full_time">Full Time</option>
                    <option value="internship">Internship</option>
                    <option value="part_time">Part Time</option>
                    <option value="contract">Contract</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="workplaceType">Workplace type</Label>
                  <select
                    id="workplaceType"
                    name="workplaceType"
                    defaultValue={editingJob?.workplace_type ?? "hybrid"}
                    className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm"
                  >
                    <option value="on_site">On-site</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="remote">Remote</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="location">Work location *</Label>
                  <Input
                    id="location"
                    name="location"
                    required
                    defaultValue={editingJob?.location ?? ""}
                    placeholder="Bengaluru / Remote"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="vacancies">Vacancies *</Label>
                  <Input
                    id="vacancies"
                    name="vacancies"
                    type="number"
                    min={1}
                    required
                    defaultValue={editingJob?.vacancies ?? 1}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="salaryMin">Min salary (annual, optional)</Label>
                  <Input
                    id="salaryMin"
                    name="salaryMin"
                    type="number"
                    min={0}
                    defaultValue={editingJob?.salary_min ?? ""}
                    placeholder="600000"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="salaryMax">Max salary (annual, optional)</Label>
                  <Input
                    id="salaryMax"
                    name="salaryMax"
                    type="number"
                    min={0}
                    defaultValue={editingJob?.salary_max ?? ""}
                    placeholder="1200000"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="description">Job description *</Label>
                  <Textarea
                    id="description"
                    name="description"
                    required
                    defaultValue={editingJob?.description ?? ""}
                    placeholder="Describe the engineering role, team, and expected impact..."
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="responsibilities">Key responsibilities</Label>
                  <Textarea
                    id="responsibilities"
                    name="responsibilities"
                    defaultValue={editingJob?.responsibilities ?? ""}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="mandatorySkills">Mandatory skills (comma-separated)</Label>
                  <Input
                    id="mandatorySkills"
                    name="mandatorySkills"
                    defaultValue={defaultMandatory}
                    placeholder="React, Node.js, SQL, Docker"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="preferredSkills">Preferred skills (comma-separated)</Label>
                  <Input
                    id="preferredSkills"
                    name="preferredSkills"
                    defaultValue={defaultPreferred}
                    placeholder="TypeScript, Redis, Kubernetes"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="eligibleCourses">
                    Eligible courses (Degree or Degree:Specialization)
                  </Label>
                  <Input
                    id="eligibleCourses"
                    name="eligibleCourses"
                    defaultValue={defaultCourses}
                    placeholder="B.Tech:Computer Science, B.E., MCA"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="eligibleGraduationYears">
                    Eligible graduation years (comma-separated)
                  </Label>
                  <Input
                    id="eligibleGraduationYears"
                    name="eligibleGraduationYears"
                    defaultValue={
                      editingJob?.eligible_graduation_years?.join(", ") ?? ""
                    }
                    placeholder="2026, 2027"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="minCgpa">Minimum CGPA (out of 10)</Label>
                  <Input
                    id="minCgpa"
                    name="minCgpa"
                    type="number"
                    step="0.01"
                    min={0}
                    max={10}
                    defaultValue={editingJob?.min_cgpa ?? ""}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="applicationDeadline">Application deadline</Label>
                  <Input
                    id="applicationDeadline"
                    name="applicationDeadline"
                    type="date"
                    defaultValue={
                      editingJob?.application_deadline
                        ? editingJob.application_deadline.slice(0, 10)
                        : ""
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="campusDriveInfo">Campus drive info (optional)</Label>
                  <Input
                    id="campusDriveInfo"
                    name="campusDriveInfo"
                    defaultValue={editingJob?.campus_drive_info ?? ""}
                    placeholder="Spring Campus Placement Drive 2027"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="interviewProcessInfo">Interview process info</Label>
                  <Input
                    id="interviewProcessInfo"
                    name="interviewProcessInfo"
                    defaultValue={editingJob?.interview_process_info ?? ""}
                    placeholder="2 rounds: Technical + Hiring Manager"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Button
                  type="submit"
                  disabled={isSaving}
                  onClick={() => setPublishNow(true)}
                >
                  {isSaving && publishNow ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Publishing...
                    </>
                  ) : (
                    "Publish Job"
                  )}
                </Button>
                <Button
                  type="submit"
                  variant="outline"
                  disabled={isSaving}
                  onClick={() => setPublishNow(false)}
                >
                  Save as Draft
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No job postings created yet"
          description="Create your first job posting or campus recruitment drive to connect with eligible students."
        />
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => (
            <Card key={job.id}>
              <CardContent className="space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-[#0F172A]">
                        {job.title}
                      </h3>
                      <Badge
                        variant={
                          job.status === "published"
                            ? "success"
                            : job.status === "paused"
                              ? "warning"
                              : "neutral"
                        }
                      >
                        {job.status}
                      </Badge>
                      {job.campus_drive_info ? (
                        <Badge>{job.campus_drive_info}</Badge>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {job.location} ({job.workplace_type.replace("_", " ")})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {job.vacancies} vacancies · {job.applicationCount} applications
                      </span>
                      {job.application_deadline ? (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          Deadline:{" "}
                          {new Date(job.application_deadline).toLocaleDateString()}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {canManage ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openEditJob(job)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      {job.status !== "published" ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="success"
                          disabled={isPending}
                          onClick={() => handleStatusChange(job.id, "published")}
                        >
                          Publish
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isPending}
                          onClick={() => handleStatusChange(job.id, "paused")}
                        >
                          Pause
                        </Button>
                      )}
                      {job.status !== "closed" ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={isPending}
                          onClick={() => handleStatusChange(job.id, "closed")}
                        >
                          Close
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                {job.requiredSkills.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {job.requiredSkills.map((sk) => (
                      <Badge
                        key={sk.id}
                        variant={sk.is_mandatory ? "default" : "neutral"}
                      >
                        {sk.skill_name}
                        {sk.is_mandatory ? " *" : ""}
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
