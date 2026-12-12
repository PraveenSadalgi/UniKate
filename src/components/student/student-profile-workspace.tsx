"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import {
  Award,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  FileDown,
  FolderGit2,
  Globe,
  GraduationCap,
  Loader2,
  Plus,
  Share2,
  Trash2,
  Upload,
} from "lucide-react";
import { StudentAiProfileAssistant } from "@/components/student/student-ai-profile-assistant";
import { PassportShareTools } from "@/components/student/passport-share-tools";
import {
  addAchievementAction,
  addCertificationAction,
  addEducationRecordAction,
  addInternshipAction,
  addProjectAction,
  addStudentSkillAction,
  deleteProfileItemAction,
  updatePassportSettingsAction,
  updateStudentCoreProfileAction,
  type ProfileActionResult,
} from "@/lib/actions/student-profile";
import type { FullStudentProfile } from "@/lib/data/student-profile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Progress, Textarea } from "@/components/ui/form-primitives";
import { PageHeader } from "@/components/ui/dashboard-primitives";

const INITIAL_RESULT: ProfileActionResult = { ok: false, message: "" };

function StatusBanner({ state }: { state: ProfileActionResult }) {
  if (!state.message) return null;
  return (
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
  );
}

type TabKey = "academic" | "skills" | "experience" | "awards" | "passport";

export function StudentProfileWorkspace({ data }: { data: FullStudentProfile }) {
  const [activeTab, setActiveTab] = useState<TabKey>("academic");
  const [formRevision, setFormRevision] = useState(0);
  const [avatarUrl, setAvatarUrl] = useState(data.profile.avatar_url ?? "");
  const [avatarStatus, setAvatarStatus] = useState("");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [isDeleting, startDeleteTransition] = useTransition();

  const [coreState, coreAction, corePending] = useActionState(
    updateStudentCoreProfileAction,
    INITIAL_RESULT
  );
  const [eduState, eduAction, eduPending] = useActionState(
    addEducationRecordAction,
    INITIAL_RESULT
  );
  const [skillState, skillAction, skillPending] = useActionState(
    addStudentSkillAction,
    INITIAL_RESULT
  );
  const [internState, internAction, internPending] = useActionState(
    addInternshipAction,
    INITIAL_RESULT
  );
  const [projState, projAction, projPending] = useActionState(
    addProjectAction,
    INITIAL_RESULT
  );
  const [certState, certAction, certPending] = useActionState(
    addCertificationAction,
    INITIAL_RESULT
  );
  const [achState, achAction, achPending] = useActionState(
    addAchievementAction,
    INITIAL_RESULT
  );
  const [passportState, passportAction, passportPending] = useActionState(
    updatePassportSettingsAction,
    INITIAL_RESULT
  );

  const sp = data.studentProfile;
  const visible = sp?.passport_visible_sections ?? {
    education: true,
    skills: true,
    projects: true,
    certifications: true,
    achievements: true,
    internships: true,
  };

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setAvatarStatus("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/student/avatar", { method: "POST", body: fd });
      const json = (await res.json()) as { avatarUrl?: string; error?: string };
      if (!res.ok || !json.avatarUrl) {
        setAvatarStatus(json.error ?? "Avatar upload failed.");
      } else {
        setAvatarUrl(json.avatarUrl);
        setAvatarStatus("Profile photo updated.");
      }
    } catch {
      setAvatarStatus("Network error uploading photo.");
    } finally {
      setUploadingAvatar(false);
    }
  }

  function handleDelete(
    table:
      | "education_records"
      | "student_skills"
      | "certifications"
      | "internships"
      | "projects"
      | "achievements",
    id: string
  ) {
    startDeleteTransition(async () => {
      await deleteProfileItemAction(table, id);
    });
  }

  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: "academic", label: "Academic & Personal" },
    { key: "skills", label: "Education & Skills" },
    { key: "experience", label: "Projects & Internships" },
    { key: "awards", label: "Certifications & Awards" },
    { key: "passport", label: "Digital Career Passport" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Academic & Professional Profile"
        description="Maintain your verified academic record, technical capabilities, projects, and Digital Career Passport."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/student/profile/resume"
              className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] hover:bg-slate-50"
            >
              <FileDown className="h-4 w-4 text-[#2563EB]" />
              ATS Resume (PDF)
            </Link>
            {sp?.passport_public && sp?.passport_slug ? (
              <Link
                href={`/passport/${sp.passport_slug}`}
                target="_blank"
                className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#2563EB] hover:bg-slate-50"
              >
                <ExternalLink className="h-4 w-4" />
                View Public Passport
              </Link>
            ) : null}
          </div>
        }
      />

      <StudentAiProfileAssistant
        initialData={data}
        onSaved={() => setFormRevision((n) => n + 1)}
      />

      {/* Profile Header & Avatar + Completion */}
      <Card className="overflow-hidden border-indigo-200/80 bg-gradient-to-r from-[#EFF6FF]/70 via-white to-[#ECFDF5]/60">
        <div className="h-1 bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#10B981]" />
        <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-indigo-200 bg-gradient-to-br from-blue-100 to-indigo-100 text-lg font-bold text-[#2563EB] shadow-xs">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt={data.profile.full_name}
                  className="h-full w-full object-cover"
                />
              ) : (
                (data.profile.full_name?.[0] ?? "S").toUpperCase()
              )}
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#0F172A]">
                {data.profile.full_name || data.profile.email}
              </h2>
              <p className="text-xs text-slate-500">
                {sp?.degree ? `${sp.degree} ${sp.specialization ? `· ${sp.specialization}` : ""}` : data.profile.email}
              </p>
              <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline">
                <Upload className="h-3.5 w-3.5" />
                {uploadingAvatar ? "Uploading photo..." : "Upload profile photo"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarUpload}
                  className="sr-only"
                />
              </label>
              {avatarStatus ? (
                <p className="mt-1 text-xs text-slate-600">{avatarStatus}</p>
              ) : null}
            </div>
          </div>

          <div className="w-full max-w-xs space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-600">Profile completion</span>
              <span className="text-[#2563EB]">
                {sp?.profile_completion_score ?? 0}%
              </span>
            </div>
            <Progress value={sp?.profile_completion_score ?? 0} />
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition-all ${
              activeTab === tab.key
                ? "bg-gradient-to-r from-[#2563EB] to-[#4F46E5] text-white shadow-sm"
                : "border border-indigo-100 bg-white/90 text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Core Academic & Personal */}
      <div key={`profile-tabs-${formRevision}`} className="space-y-6">
      {activeTab === "academic" ? (
        <Card>
          <CardHeader>
            <CardTitle>Personal, Academic &amp; Career Preferences</CardTitle>
            <CardDescription>
              Used for job eligibility checks, deterministic compatibility scoring, and your Digital Career Passport.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={coreAction} className="space-y-4">
              <StatusBanner state={coreState} />

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="fullName">Full name</Label>
                  <Input
                    id="fullName"
                    name="fullName"
                    required
                    defaultValue={data.profile.full_name}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="phone">Phone (kept private from public passport)</Label>
                  <Input
                    id="phone"
                    name="phone"
                    defaultValue={data.profile.phone ?? ""}
                    placeholder="+91 98765 43210"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="headline">Professional headline</Label>
                  <Input
                    id="headline"
                    name="headline"
                    defaultValue={sp?.headline ?? ""}
                    placeholder="Final-year Computer Science student focused on Full-Stack & Cloud"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="bio">Bio / Summary</Label>
                  <Textarea
                    id="bio"
                    name="bio"
                    defaultValue={sp?.bio ?? ""}
                    placeholder="Summarize your technical focus, coursework, and career goals..."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="institution">College / Institution</Label>
                  <Input
                    id="institution"
                    name="institution"
                    defaultValue={sp?.institution ?? ""}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="university">University</Label>
                  <Input
                    id="university"
                    name="university"
                    defaultValue={sp?.university ?? ""}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="degree">Degree / Course</Label>
                  <Input
                    id="degree"
                    name="degree"
                    defaultValue={sp?.degree ?? ""}
                    placeholder="B.Tech"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="specialization">Specialization</Label>
                  <Input
                    id="specialization"
                    name="specialization"
                    defaultValue={sp?.specialization ?? ""}
                    placeholder="Computer Science"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="currentSemester">Current semester</Label>
                  <Input
                    id="currentSemester"
                    name="currentSemester"
                    type="number"
                    min={1}
                    max={16}
                    defaultValue={sp?.current_semester ?? ""}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="graduationYear">Graduation year</Label>
                  <Input
                    id="graduationYear"
                    name="graduationYear"
                    type="number"
                    min={1990}
                    max={2100}
                    defaultValue={sp?.graduation_year ?? ""}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cgpa">CGPA (out of 10)</Label>
                  <Input
                    id="cgpa"
                    name="cgpa"
                    type="number"
                    step="0.01"
                    min={0}
                    max={10}
                    defaultValue={sp?.cgpa ?? ""}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="percentage">Percentage (%)</Label>
                  <Input
                    id="percentage"
                    name="percentage"
                    type="number"
                    step="0.01"
                    min={0}
                    max={100}
                    defaultValue={sp?.percentage ?? ""}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="githubUrl">GitHub URL</Label>
                  <Input
                    id="githubUrl"
                    name="githubUrl"
                    type="url"
                    defaultValue={sp?.github_url ?? ""}
                    placeholder="https://github.com/username"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="linkedinUrl">LinkedIn URL</Label>
                  <Input
                    id="linkedinUrl"
                    name="linkedinUrl"
                    type="url"
                    defaultValue={sp?.linkedin_url ?? ""}
                    placeholder="https://linkedin.com/in/username"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="portfolioUrl">Portfolio / Website URL</Label>
                  <Input
                    id="portfolioUrl"
                    name="portfolioUrl"
                    type="url"
                    defaultValue={sp?.portfolio_url ?? ""}
                    placeholder="https://yourportfolio.dev"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="softSkills">Soft skills (comma-separated)</Label>
                  <Input
                    id="softSkills"
                    name="softSkills"
                    defaultValue={(sp?.soft_skills ?? []).join(", ")}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="careerInterests">Career interests (comma-separated)</Label>
                  <Input
                    id="careerInterests"
                    name="careerInterests"
                    defaultValue={(sp?.career_interests ?? []).join(", ")}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="preferredRoles">Preferred job roles</Label>
                  <Input
                    id="preferredRoles"
                    name="preferredRoles"
                    defaultValue={(sp?.preferred_roles ?? []).join(", ")}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="preferredLocations">Preferred locations</Label>
                  <Input
                    id="preferredLocations"
                    name="preferredLocations"
                    defaultValue={(sp?.preferred_locations ?? []).join(", ")}
                  />
                </div>
              </div>

              <Button type="submit" disabled={corePending}>
                {corePending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Profile Details"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {/* Tab 2: Education & Skills */}
      {activeTab === "skills" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-[#2563EB]" />
                Education History
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <form action={eduAction} className="space-y-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <StatusBanner state={eduState} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input name="level" placeholder="Level (e.g., Bachelors, 12th)" required />
                  <Input name="institution" placeholder="Institution name" required />
                  <Input name="boardOrUniversity" placeholder="Board / University" />
                  <Input name="degree" placeholder="Degree / Stream" />
                  <Input name="startYear" type="number" placeholder="Start year" />
                  <Input name="endYear" type="number" placeholder="End year" />
                  <Input name="scoreValue" type="number" step="0.01" placeholder="Score (e.g., 8.8)" />
                  <Input name="scoreScale" placeholder="Scale (CGPA / %)" />
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input type="checkbox" name="isCurrent" /> Currently enrolled
                </label>
                <Button type="submit" size="sm" disabled={eduPending}>
                  <Plus className="h-4 w-4" />
                  Add Education Record
                </Button>
              </form>

              <ul className="space-y-2.5">
                {data.education.map((edu) => (
                  <li
                    key={edu.id}
                    className="flex items-start justify-between gap-2 rounded-lg border border-[#E2E8F0] p-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#0F172A]">
                        {edu.level} · {edu.institution}
                      </p>
                      <p className="text-xs text-slate-500">
                        {[edu.degree, edu.board_or_university, edu.score_value ? `${edu.score_value} ${edu.score_scale ?? ""}` : null]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => handleDelete("education_records", edu.id)}
                      aria-label="Delete education record"
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Technical &amp; Domain Skills</CardTitle>
              <CardDescription>
                Normalized automatically for explainable job compatibility matching.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form action={skillAction} className="space-y-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <StatusBanner state={skillState} />
                <div className="grid gap-3 sm:grid-cols-3">
                  <Input name="skillName" placeholder="e.g., Docker" required />
                  <select
                    name="category"
                    defaultValue="technical"
                    className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
                  >
                    <option value="technical">Technical</option>
                    <option value="tool">Tool</option>
                    <option value="domain">Domain</option>
                    <option value="soft">Soft</option>
                  </select>
                  <select
                    name="proficiencyLevel"
                    defaultValue="intermediate"
                    className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
                <Button type="submit" size="sm" disabled={skillPending}>
                  <Plus className="h-4 w-4" />
                  Add Skill
                </Button>
              </form>

              <div className="flex flex-wrap gap-2">
                {data.skills.map((skill) => (
                  <span
                    key={skill.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-medium text-[#0F172A]"
                  >
                    <span>{skill.skill_name}</span>
                    <span className="text-slate-400">({skill.proficiency_level})</span>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => handleDelete("student_skills", skill.id)}
                      aria-label={`Remove ${skill.skill_name}`}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Tab 3: Projects & Internships */}
      {activeTab === "experience" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FolderGit2 className="h-4 w-4 text-[#2563EB]" />
                Projects
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <form action={projAction} className="space-y-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <StatusBanner state={projState} />
                <Input name="title" placeholder="Project title" required />
                <Textarea name="summary" placeholder="Project summary & architecture..." required />
                <Input name="techStack" placeholder="Tech stack (React, Python, PostgreSQL)" />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input name="repositoryUrl" type="url" placeholder="GitHub repository URL" />
                  <Input name="liveUrl" type="url" placeholder="Live demo URL" />
                </div>
                <Button type="submit" size="sm" disabled={projPending}>
                  <Plus className="h-4 w-4" />
                  Add Project
                </Button>
              </form>

              <ul className="space-y-2.5">
                {data.projects.map((p) => (
                  <li key={p.id} className="rounded-lg border border-[#E2E8F0] p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#0F172A]">{p.title}</p>
                        <p className="mt-1 text-xs text-slate-600">{p.summary}</p>
                        {p.tech_stack.length > 0 ? (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {p.tech_stack.map((t) => (
                              <Badge key={t}>{t}</Badge>
                            ))}
                          </div>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => handleDelete("projects", p.id)}
                        aria-label="Delete project"
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-[#2563EB]" />
                Internships &amp; Work Experience
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <form action={internAction} className="space-y-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <StatusBanner state={internState} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input name="companyName" placeholder="Company name" required />
                  <Input name="roleTitle" placeholder="Role title" required />
                  <Input name="startDate" type="date" required />
                  <Input name="endDate" type="date" />
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <input type="checkbox" name="isCurrent" /> Currently working here
                </label>
                <Textarea name="description" placeholder="Key contributions & outcomes..." />
                <Input name="skillsUsed" placeholder="Skills used (comma-separated)" />
                <Button type="submit" size="sm" disabled={internPending}>
                  <Plus className="h-4 w-4" />
                  Add Internship
                </Button>
              </form>

              <ul className="space-y-2.5">
                {data.internships.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-2 rounded-lg border border-[#E2E8F0] p-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#0F172A]">
                        {item.role_title} · {item.company_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.start_date} – {item.is_current ? "Present" : item.end_date ?? "N/A"}
                      </p>
                      {item.description ? (
                        <p className="mt-1 text-xs text-slate-600">{item.description}</p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => handleDelete("internships", item.id)}
                      aria-label="Delete internship"
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Tab 4: Certifications & Achievements */}
      {activeTab === "awards" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Certifications</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <form action={certAction} className="space-y-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <StatusBanner state={certState} />
                <Input name="title" placeholder="Certification title" required />
                <Input name="issuingOrganization" placeholder="Issuing organization" required />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input name="issueDate" type="date" />
                  <Input name="credentialId" placeholder="Credential ID (optional)" />
                </div>
                <Input name="credentialUrl" type="url" placeholder="Credential URL (optional)" />
                <Input name="skillsCovered" placeholder="Skills covered (comma-separated)" />
                <Button type="submit" size="sm" disabled={certPending}>
                  <Plus className="h-4 w-4" />
                  Add Certification
                </Button>
              </form>

              <ul className="space-y-2.5">
                {data.certifications.map((c) => (
                  <li
                    key={c.id}
                    className="flex items-start justify-between gap-2 rounded-lg border border-[#E2E8F0] p-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#0F172A]">{c.title}</p>
                      <p className="text-xs text-slate-500">{c.issuing_organization}</p>
                    </div>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => handleDelete("certifications", c.id)}
                      aria-label="Delete certification"
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-4 w-4 text-[#10B981]" />
                Hackathon &amp; Competition Achievements
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <form action={achAction} className="space-y-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <StatusBanner state={achState} />
                <Input name="title" placeholder="Achievement title" required />
                <div className="grid gap-3 sm:grid-cols-2">
                  <select
                    name="category"
                    defaultValue="hackathon"
                    className="h-10 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
                  >
                    <option value="hackathon">Hackathon</option>
                    <option value="competition">Competition</option>
                    <option value="award">Award</option>
                    <option value="publication">Publication</option>
                    <option value="leadership">Leadership</option>
                  </select>
                  <Input name="issuer" placeholder="Organizer / Issuer" />
                </div>
                <Input name="achievedAt" type="date" />
                <Textarea name="description" placeholder="Outcome / rank / project impact..." />
                <Button type="submit" size="sm" disabled={achPending}>
                  <Plus className="h-4 w-4" />
                  Add Achievement
                </Button>
              </form>

              <ul className="space-y-2.5">
                {data.achievements.map((a) => (
                  <li
                    key={a.id}
                    className="flex items-start justify-between gap-2 rounded-lg border border-[#E2E8F0] p-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#0F172A]">{a.title}</p>
                      <p className="text-xs text-slate-500">
                        {a.category} {a.issuer ? `· ${a.issuer}` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => handleDelete("achievements", a.id)}
                      aria-label="Delete achievement"
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Tab 5: Digital Career Passport */}
      {activeTab === "passport" ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Share2 className="h-4 w-4 text-[#2563EB]" />
              Digital Career Passport &amp; Selective Sharing
            </CardTitle>
            <CardDescription>
              Share your confirmed academic profile via a public URL while keeping private vault documents, phone number, and email completely hidden.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={passportAction} className="space-y-5">
              <StatusBanner state={passportState} />

              <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="flex items-center gap-3">
                  <Globe className="h-5 w-5 text-[#2563EB]" />
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">
                      Enable Public Digital Career Passport
                    </p>
                    <p className="text-xs text-slate-500">
                      Allows recruiters or mentors with your link to view selected sections.
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  name="passportPublic"
                  defaultChecked={Boolean(sp?.passport_public)}
                  className="h-4 w-4 accent-[#2563EB]"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="passportSlug">Career Passport URL Slug</Label>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-slate-500">/passport/</span>
                  <Input
                    id="passportSlug"
                    name="passportSlug"
                    required
                    defaultValue={
                      sp?.passport_slug ??
                      `student-${data.profile.id.slice(0, 8)}`
                    }
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Visible Sections on Public Passport</Label>
                <div className="grid gap-2 sm:grid-cols-3">
                  {[
                    { key: "education", label: "Education History" },
                    { key: "skills", label: "Skills" },
                    { key: "projects", label: "Projects" },
                    { key: "certifications", label: "Certifications" },
                    { key: "internships", label: "Internships" },
                    { key: "achievements", label: "Achievements" },
                  ].map((sec) => (
                    <label
                      key={sec.key}
                      className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A]"
                    >
                      <input
                        type="checkbox"
                        name={`sec_${sec.key}`}
                        defaultChecked={visible[sec.key] !== false}
                        className="accent-[#2563EB]"
                      />
                      {sec.label}
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" disabled={passportPending}>
                  {passportPending ? "Saving..." : "Save Passport Preferences"}
                </Button>
                {sp?.passport_public && sp?.passport_slug ? (
                  <Link
                    href={`/passport/${sp.passport_slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:underline"
                  >
                    <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                    Open /passport/{sp.passport_slug}
                  </Link>
                ) : null}
              </div>

              <div className="border-t border-[#E2E8F0] pt-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Quick Share &amp; Export
                </p>
                <PassportShareTools
                  slug={sp?.passport_public ? sp?.passport_slug : null}
                  fullName={data.profile.full_name || "UniKate Student"}
                  headline={sp?.headline}
                  topSkills={data.skills.map((s) => s.skill_name)}
                  resumeHref="/student/profile/resume"
                />
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}
      </div>
    </div>
  );
}
