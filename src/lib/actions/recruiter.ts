"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasActiveCompanyAccess, requirePortalAccess } from "@/lib/auth/session";
import { normalizeSkillName, parseCommaSeparatedList } from "@/lib/auth/validation";
import {
  applicationStatusUpdateSchema,
  companyInviteCreateSchema,
  companyProfileUpdateSchema,
  jobPostingSchema,
  parseEligibleCoursesInput,
} from "@/lib/validation/recruiter";
import type { ApplicationStatus, CompanyRole, JobStatus } from "@/types/database";

export interface RecruiterActionResult {
  ok: boolean;
  message: string;
  generatedToken?: string;
}

function parseOptionalNumber(raw: FormDataEntryValue | null): number | null {
  const s = String(raw ?? "").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export async function updateCompanyProfileAction(
  _prev: RecruiterActionResult,
  formData: FormData
): Promise<RecruiterActionResult> {
  const ctx = await requirePortalAccess("recruiter");
  const companyId = String(formData.get("companyId") ?? "");

  if (!hasActiveCompanyAccess(ctx, companyId, ["company_owner"])) {
    return { ok: false, message: "Only a Company Owner can update company details." };
  }

  const parsed = companyProfileUpdateSchema.safeParse({
    name: formData.get("name"),
    industry: formData.get("industry") ?? "",
    website: formData.get("website") ?? "",
    companySize: formData.get("companySize") ?? "",
    headquarters: formData.get("headquarters") ?? "",
    contactEmail: formData.get("contactEmail") ?? "",
    contactPhone: formData.get("contactPhone") ?? "",
    description: formData.get("description") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid company profile fields.",
    };
  }

  const d = parsed.data;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("companies")
    .update({
      name: d.name,
      industry: d.industry || null,
      website: d.website || null,
      company_size: d.companySize || null,
      headquarters: d.headquarters || null,
      contact_email: d.contactEmail || null,
      contact_phone: d.contactPhone || null,
      description: d.description || null,
    })
    .eq("id", companyId);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/recruiter/company");
  revalidatePath("/recruiter");
  return { ok: true, message: "Company profile updated." };
}

export async function createCompanyInvitationAction(
  _prev: RecruiterActionResult,
  formData: FormData
): Promise<RecruiterActionResult> {
  const ctx = await requirePortalAccess("recruiter");
  const companyId = String(formData.get("companyId") ?? "");

  if (!hasActiveCompanyAccess(ctx, companyId, ["company_owner"])) {
    return { ok: false, message: "Only a Company Owner can invite team members." };
  }

  const parsed = companyInviteCreateSchema.safeParse({
    email: formData.get("email"),
    role: formData.get("role"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid invitation details.",
    };
  }

  const rawToken = crypto.randomBytes(24).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(Date.now() + 7 * 86_400_000).toISOString();

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("company_invitations").insert({
    company_id: companyId,
    email: parsed.data.email.toLowerCase(),
    role: parsed.data.role,
    token_hash: tokenHash,
    status: "pending",
    invited_by: ctx.userId,
    expires_at: expiresAt,
  });

  if (error) return { ok: false, message: error.message };

  const admin = createSupabaseAdminClient();
  await admin.from("audit_logs").insert({
    actor_id: ctx.userId,
    company_id: companyId,
    action: "company_invitation_created",
    resource_type: "company_invitation",
    details: { email: parsed.data.email.toLowerCase(), role: parsed.data.role },
  });

  revalidatePath("/recruiter/team");
  return {
    ok: true,
    message: `Invitation created for ${parsed.data.email}. Share this one-time token securely with your colleague:`,
    generatedToken: rawToken,
  };
}

export async function revokeInvitationAction(
  companyId: string,
  invitationId: string
): Promise<RecruiterActionResult> {
  const ctx = await requirePortalAccess("recruiter");
  if (!hasActiveCompanyAccess(ctx, companyId, ["company_owner"])) {
    return { ok: false, message: "Only a Company Owner can revoke invitations." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("company_invitations")
    .update({ status: "revoked" })
    .eq("id", invitationId)
    .eq("company_id", companyId)
    .eq("status", "pending");

  if (error) return { ok: false, message: error.message };
  revalidatePath("/recruiter/team");
  return { ok: true, message: "Invitation revoked." };
}

export async function updateMemberRoleAction(
  companyId: string,
  memberId: string,
  role: CompanyRole,
  isActive: boolean
): Promise<RecruiterActionResult> {
  const ctx = await requirePortalAccess("recruiter");
  if (!hasActiveCompanyAccess(ctx, companyId, ["company_owner"])) {
    return { ok: false, message: "Only a Company Owner can manage member roles." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("company_members")
    .update({ role, is_active: isActive })
    .eq("id", memberId)
    .eq("company_id", companyId);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/recruiter/team");
  return { ok: true, message: "Team member updated." };
}

export async function saveJobPostingAction(
  _prev: RecruiterActionResult,
  formData: FormData
): Promise<RecruiterActionResult> {
  const ctx = await requirePortalAccess("recruiter");
  const companyId = String(formData.get("companyId") ?? "");
  const jobId = String(formData.get("jobId") ?? "").trim() || null;

  if (!hasActiveCompanyAccess(ctx, companyId, ["company_owner", "hiring_manager"])) {
    return {
      ok: false,
      message: "Only Company Owners and Hiring Managers can manage job postings.",
    };
  }

  const gradYearsRaw = parseCommaSeparatedList(
    String(formData.get("eligibleGraduationYears") ?? "")
  );
  const eligibleGraduationYears = gradYearsRaw
    .map((y) => Number(y))
    .filter((y) => Number.isInteger(y) && y >= 1990 && y <= 2100);

  const parsed = jobPostingSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    responsibilities: formData.get("responsibilities") ?? "",
    employmentType: formData.get("employmentType") ?? "full_time",
    workplaceType: formData.get("workplaceType") ?? "hybrid",
    location: formData.get("location"),
    salaryMin: parseOptionalNumber(formData.get("salaryMin")),
    salaryMax: parseOptionalNumber(formData.get("salaryMax")),
    salaryCurrency: String(formData.get("salaryCurrency") ?? "INR").toUpperCase(),
    vacancies: parseOptionalNumber(formData.get("vacancies")) ?? 1,
    minCgpa: parseOptionalNumber(formData.get("minCgpa")),
    minPercentage: parseOptionalNumber(formData.get("minPercentage")),
    minExperienceYears: parseOptionalNumber(formData.get("minExperienceYears")) ?? 0,
    eligibleGraduationYears,
    eligibleCourses: parseEligibleCoursesInput(
      String(formData.get("eligibleCourses") ?? "")
    ),
    mandatorySkills: parseCommaSeparatedList(
      String(formData.get("mandatorySkills") ?? "")
    ),
    preferredSkills: parseCommaSeparatedList(
      String(formData.get("preferredSkills") ?? "")
    ),
    applicationDeadline: formData.get("applicationDeadline") ?? "",
    campusDriveInfo: formData.get("campusDriveInfo") ?? "",
    interviewProcessInfo: formData.get("interviewProcessInfo") ?? "",
    publishNow: formData.get("publishNow") === "true",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Please review job fields.",
    };
  }

  const d = parsed.data;
  const supabase = await createSupabaseServerClient();
  const nextStatus: JobStatus = d.publishNow ? "published" : "draft";
  const deadlineIso = d.applicationDeadline
    ? new Date(d.applicationDeadline).toISOString()
    : null;

  let resolvedJobId = jobId;

  if (resolvedJobId) {
    const { error: updErr } = await supabase
      .from("jobs")
      .update({
        title: d.title,
        description: d.description,
        responsibilities: d.responsibilities || null,
        employment_type: d.employmentType,
        workplace_type: d.workplaceType,
        location: d.location,
        salary_min: d.salaryMin,
        salary_max: d.salaryMax,
        salary_currency: d.salaryCurrency,
        vacancies: d.vacancies,
        min_cgpa: d.minCgpa,
        min_percentage: d.minPercentage,
        min_experience_years: d.minExperienceYears,
        eligible_graduation_years: d.eligibleGraduationYears,
        application_deadline: deadlineIso,
        campus_drive_info: d.campusDriveInfo || null,
        interview_process_info: d.interviewProcessInfo || null,
        status: nextStatus,
        published_at: d.publishNow ? new Date().toISOString() : null,
      })
      .eq("id", resolvedJobId)
      .eq("company_id", companyId);

    if (updErr) return { ok: false, message: updErr.message };
  } else {
    const { data: created, error: insErr } = await supabase
      .from("jobs")
      .insert({
        company_id: companyId,
        created_by: ctx.userId,
        title: d.title,
        description: d.description,
        responsibilities: d.responsibilities || null,
        employment_type: d.employmentType,
        workplace_type: d.workplaceType,
        location: d.location,
        salary_min: d.salaryMin,
        salary_max: d.salaryMax,
        salary_currency: d.salaryCurrency,
        vacancies: d.vacancies,
        min_cgpa: d.minCgpa,
        min_percentage: d.minPercentage,
        min_experience_years: d.minExperienceYears,
        eligible_graduation_years: d.eligibleGraduationYears,
        application_deadline: deadlineIso,
        campus_drive_info: d.campusDriveInfo || null,
        interview_process_info: d.interviewProcessInfo || null,
        status: nextStatus,
        published_at: d.publishNow ? new Date().toISOString() : null,
      })
      .select("id")
      .single();

    if (insErr || !created) {
      return { ok: false, message: insErr?.message ?? "Failed to create job." };
    }
    resolvedJobId = created.id as string;
  }

  // Sync eligible courses & required skills cleanly
  await supabase.from("job_eligible_courses").delete().eq("job_id", resolvedJobId);
  if (d.eligibleCourses.length > 0) {
    await supabase.from("job_eligible_courses").insert(
      d.eligibleCourses.map((c) => ({
        job_id: resolvedJobId,
        degree: c.degree,
        specialization: c.specialization ?? null,
      }))
    );
  }

  await supabase.from("job_required_skills").delete().eq("job_id", resolvedJobId);
  const skillMap = new Map<
    string,
    { skill_name: string; normalized_name: string; is_mandatory: boolean }
  >();
  for (const s of d.preferredSkills) {
    const norm = normalizeSkillName(s);
    if (norm) skillMap.set(norm, { skill_name: s, normalized_name: norm, is_mandatory: false });
  }
  for (const s of d.mandatorySkills) {
    const norm = normalizeSkillName(s);
    if (norm) skillMap.set(norm, { skill_name: s, normalized_name: norm, is_mandatory: true });
  }
  if (skillMap.size > 0) {
    await supabase.from("job_required_skills").insert(
      Array.from(skillMap.values()).map((sk) => ({
        job_id: resolvedJobId,
        ...sk,
      }))
    );
  }

  revalidatePath("/recruiter/jobs");
  revalidatePath("/recruiter");
  revalidatePath("/student");
  revalidatePath("/student/jobs");
  return {
    ok: true,
    message: d.publishNow
      ? "Job published and visible in the Student Portal."
      : "Job saved as draft.",
  };
}

export async function changeJobStatusAction(
  companyId: string,
  jobId: string,
  status: JobStatus
): Promise<RecruiterActionResult> {
  const ctx = await requirePortalAccess("recruiter");
  if (!hasActiveCompanyAccess(ctx, companyId, ["company_owner", "hiring_manager"])) {
    return { ok: false, message: "Not authorized to update job status." };
  }

  const supabase = await createSupabaseServerClient();
  const patch: Record<string, unknown> = { status };
  if (status === "published") {
    patch.published_at = new Date().toISOString();
  }

  const { error } = await supabase
    .from("jobs")
    .update(patch)
    .eq("id", jobId)
    .eq("company_id", companyId);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/recruiter/jobs");
  revalidatePath("/recruiter");
  return { ok: true, message: `Job status updated to ${status}.` };
}

export async function updateApplicationStatusAction(
  companyId: string,
  applicationId: string,
  payload: {
    status: ApplicationStatus;
    internalRemarks?: string;
    note?: string;
  }
): Promise<RecruiterActionResult> {
  const ctx = await requirePortalAccess("recruiter");
  if (!hasActiveCompanyAccess(ctx, companyId, ["company_owner", "hiring_manager"])) {
    return { ok: false, message: "Only Company Owners or Hiring Managers can update applications." };
  }

  const parsed = applicationStatusUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid status update.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: appRow } = await supabase
    .from("applications")
    .select("id, job_id, student_id, status, job:jobs(company_id, title)")
    .eq("id", applicationId)
    .maybeSingle();

  const jobRel = appRow?.job
    ? Array.isArray(appRow.job)
      ? appRow.job[0]
      : appRow.job
    : null;

  if (
    !appRow ||
    (jobRel as { company_id?: string } | null)?.company_id !== companyId
  ) {
    return { ok: false, message: "Application not found in your company workspace." };
  }

  const updatePatch: Record<string, unknown> = { status: parsed.data.status };
  if (parsed.data.internalRemarks !== undefined) {
    updatePatch.internal_remarks = parsed.data.internalRemarks;
  }

  const { error: updErr } = await supabase
    .from("applications")
    .update(updatePatch)
    .eq("id", applicationId);

  if (updErr) return { ok: false, message: updErr.message };

  await supabase.from("application_status_history").insert({
    application_id: applicationId,
    from_status: appRow.status,
    to_status: parsed.data.status,
    changed_by: ctx.userId,
    note: parsed.data.note || null,
  });

  const jobTitle = (jobRel as { title?: string } | null)?.title ?? "a position";
  const admin = createSupabaseAdminClient();
  await admin.from("notifications").insert({
    user_id: appRow.student_id,
    type: parsed.data.status === "shortlisted" ? "shortlisted" : "application_update",
    title:
      parsed.data.status === "shortlisted"
        ? `Shortlisted for ${jobTitle}`
        : `Application status updated: ${parsed.data.status.replace("_", " ")}`,
    body:
      parsed.data.note ||
      `Your application status for ${jobTitle} changed to ${parsed.data.status.replace("_", " ")}.`,
    action_url: "/student/applications",
  });

  revalidatePath("/recruiter/applications");
  revalidatePath("/recruiter/candidates");
  revalidatePath("/recruiter");
  return { ok: true, message: "Application updated." };
}
