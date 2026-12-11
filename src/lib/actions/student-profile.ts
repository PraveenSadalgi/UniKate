"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requirePortalAccess } from "@/lib/auth/session";
import {
  normalizeSkillName,
  parseCommaSeparatedList,
} from "@/lib/auth/validation";
import { recomputeProfileCompletion } from "@/lib/data/student-profile";
import {
  achievementSchema,
  certificationSchema,
  educationRecordSchema,
  extractedDocumentPayloadSchema,
  internshipSchema,
  passportSettingsSchema,
  projectSchema,
  studentProfileCoreSchema,
  studentSkillSchema,
} from "@/lib/validation/student";

export interface ProfileActionResult {
  ok: boolean;
  message: string;
}

function parseOptionalNumber(raw: FormDataEntryValue | null): number | null {
  const s = String(raw ?? "").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export async function updateStudentCoreProfileAction(
  _prev: ProfileActionResult,
  formData: FormData
): Promise<ProfileActionResult> {
  const ctx = await requirePortalAccess("student");

  const parsed = studentProfileCoreSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone") ?? "",
    headline: formData.get("headline") ?? "",
    bio: formData.get("bio") ?? "",
    institution: formData.get("institution") ?? "",
    university: formData.get("university") ?? "",
    degree: formData.get("degree") ?? "",
    specialization: formData.get("specialization") ?? "",
    currentSemester: parseOptionalNumber(formData.get("currentSemester")),
    graduationYear: parseOptionalNumber(formData.get("graduationYear")),
    cgpa: parseOptionalNumber(formData.get("cgpa")),
    percentage: parseOptionalNumber(formData.get("percentage")),
    githubUrl: formData.get("githubUrl") ?? "",
    linkedinUrl: formData.get("linkedinUrl") ?? "",
    portfolioUrl: formData.get("portfolioUrl") ?? "",
    softSkills: parseCommaSeparatedList(String(formData.get("softSkills") ?? "")),
    careerInterests: parseCommaSeparatedList(
      String(formData.get("careerInterests") ?? "")
    ),
    preferredRoles: parseCommaSeparatedList(
      String(formData.get("preferredRoles") ?? "")
    ),
    preferredLocations: parseCommaSeparatedList(
      String(formData.get("preferredLocations") ?? "")
    ),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Please check profile fields.",
    };
  }

  const d = parsed.data;
  const supabase = await createSupabaseServerClient();

  const { error: pErr } = await supabase
    .from("profiles")
    .update({
      full_name: d.fullName,
      phone: d.phone || null,
    })
    .eq("id", ctx.userId);

  if (pErr) return { ok: false, message: pErr.message };

  const { error: spErr } = await supabase.from("student_profiles").upsert(
    {
      user_id: ctx.userId,
      headline: d.headline || null,
      bio: d.bio || null,
      institution: d.institution || null,
      university: d.university || null,
      degree: d.degree || null,
      specialization: d.specialization || null,
      current_semester: d.currentSemester,
      graduation_year: d.graduationYear,
      cgpa: d.cgpa,
      percentage: d.percentage,
      github_url: d.githubUrl || null,
      linkedin_url: d.linkedinUrl || null,
      portfolio_url: d.portfolioUrl || null,
      soft_skills: d.softSkills,
      career_interests: d.careerInterests,
      preferred_roles: d.preferredRoles,
      preferred_locations: d.preferredLocations,
    },
    { onConflict: "user_id" }
  );

  if (spErr) return { ok: false, message: spErr.message };

  await recomputeProfileCompletion(ctx.userId);
  revalidatePath("/student/profile");
  revalidatePath("/student");
  return { ok: true, message: "Academic and personal profile saved." };
}

export async function addEducationRecordAction(
  _prev: ProfileActionResult,
  formData: FormData
): Promise<ProfileActionResult> {
  const ctx = await requirePortalAccess("student");

  const parsed = educationRecordSchema.safeParse({
    level: formData.get("level"),
    institution: formData.get("institution"),
    boardOrUniversity: formData.get("boardOrUniversity") ?? "",
    degree: formData.get("degree") ?? "",
    specialization: formData.get("specialization") ?? "",
    startYear: parseOptionalNumber(formData.get("startYear")),
    endYear: parseOptionalNumber(formData.get("endYear")),
    scoreValue: parseOptionalNumber(formData.get("scoreValue")),
    scoreScale: formData.get("scoreScale") ?? "",
    isCurrent: formData.get("isCurrent") === "on",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid education record.",
    };
  }

  const d = parsed.data;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("education_records").insert({
    student_id: ctx.userId,
    level: d.level,
    institution: d.institution,
    board_or_university: d.boardOrUniversity || null,
    degree: d.degree || null,
    specialization: d.specialization || null,
    start_year: d.startYear,
    end_year: d.endYear,
    score_value: d.scoreValue,
    score_scale: d.scoreScale || null,
    is_current: d.isCurrent,
  });

  if (error) return { ok: false, message: error.message };

  await recomputeProfileCompletion(ctx.userId);
  revalidatePath("/student/profile");
  return { ok: true, message: "Education record added." };
}

export async function deleteProfileItemAction(
  table:
    | "education_records"
    | "student_skills"
    | "certifications"
    | "internships"
    | "projects"
    | "achievements",
  id: string
): Promise<ProfileActionResult> {
  const ctx = await requirePortalAccess("student");
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from(table)
    .delete()
    .eq("id", id)
    .eq("student_id", ctx.userId);

  if (error) return { ok: false, message: error.message };

  await recomputeProfileCompletion(ctx.userId);
  revalidatePath("/student/profile");
  revalidatePath("/student");
  return { ok: true, message: "Entry removed." };
}

export async function addStudentSkillAction(
  _prev: ProfileActionResult,
  formData: FormData
): Promise<ProfileActionResult> {
  const ctx = await requirePortalAccess("student");
  const parsed = studentSkillSchema.safeParse({
    skillName: formData.get("skillName"),
    category: formData.get("category") ?? "technical",
    proficiencyLevel: formData.get("proficiencyLevel") ?? "intermediate",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid skill.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("student_skills").upsert(
    {
      student_id: ctx.userId,
      skill_name: parsed.data.skillName,
      normalized_name: normalizeSkillName(parsed.data.skillName),
      category: parsed.data.category,
      proficiency_level: parsed.data.proficiencyLevel,
      source: "manual",
    },
    { onConflict: "student_id,normalized_name" }
  );

  if (error) return { ok: false, message: error.message };

  await recomputeProfileCompletion(ctx.userId);
  revalidatePath("/student/profile");
  revalidatePath("/student");
  return { ok: true, message: "Skill saved." };
}

export async function addCertificationAction(
  _prev: ProfileActionResult,
  formData: FormData
): Promise<ProfileActionResult> {
  const ctx = await requirePortalAccess("student");
  const parsed = certificationSchema.safeParse({
    title: formData.get("title"),
    issuingOrganization: formData.get("issuingOrganization"),
    issueDate: formData.get("issueDate") ?? "",
    expiryDate: formData.get("expiryDate") ?? "",
    credentialId: formData.get("credentialId") ?? "",
    credentialUrl: formData.get("credentialUrl") ?? "",
    skillsCovered: parseCommaSeparatedList(
      String(formData.get("skillsCovered") ?? "")
    ),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid certification details.",
    };
  }

  const d = parsed.data;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("certifications").insert({
    student_id: ctx.userId,
    title: d.title,
    issuing_organization: d.issuingOrganization,
    issue_date: d.issueDate || null,
    expiry_date: d.expiryDate || null,
    credential_id: d.credentialId || null,
    credential_url: d.credentialUrl || null,
    skills_covered: d.skillsCovered,
  });

  if (error) return { ok: false, message: error.message };

  await recomputeProfileCompletion(ctx.userId);
  revalidatePath("/student/profile");
  return { ok: true, message: "Certification added." };
}

export async function addInternshipAction(
  _prev: ProfileActionResult,
  formData: FormData
): Promise<ProfileActionResult> {
  const ctx = await requirePortalAccess("student");
  const parsed = internshipSchema.safeParse({
    companyName: formData.get("companyName"),
    roleTitle: formData.get("roleTitle"),
    startDate: formData.get("startDate"),
    endDate: formData.get("endDate") ?? "",
    isCurrent: formData.get("isCurrent") === "on",
    description: formData.get("description") ?? "",
    skillsUsed: parseCommaSeparatedList(String(formData.get("skillsUsed") ?? "")),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid internship details.",
    };
  }

  const d = parsed.data;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("internships").insert({
    student_id: ctx.userId,
    company_name: d.companyName,
    role_title: d.roleTitle,
    start_date: d.startDate,
    end_date: d.isCurrent ? null : d.endDate || null,
    is_current: d.isCurrent,
    description: d.description || null,
    skills_used: d.skillsUsed,
  });

  if (error) return { ok: false, message: error.message };

  await recomputeProfileCompletion(ctx.userId);
  revalidatePath("/student/profile");
  return { ok: true, message: "Experience added." };
}

export async function addProjectAction(
  _prev: ProfileActionResult,
  formData: FormData
): Promise<ProfileActionResult> {
  const ctx = await requirePortalAccess("student");
  const parsed = projectSchema.safeParse({
    title: formData.get("title"),
    summary: formData.get("summary"),
    techStack: parseCommaSeparatedList(String(formData.get("techStack") ?? "")),
    repositoryUrl: formData.get("repositoryUrl") ?? "",
    liveUrl: formData.get("liveUrl") ?? "",
    highlights: parseCommaSeparatedList(String(formData.get("highlights") ?? "")),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid project details.",
    };
  }

  const d = parsed.data;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("projects").insert({
    student_id: ctx.userId,
    title: d.title,
    summary: d.summary,
    tech_stack: d.techStack,
    repository_url: d.repositoryUrl || null,
    live_url: d.liveUrl || null,
    highlights: d.highlights,
  });

  if (error) return { ok: false, message: error.message };

  await recomputeProfileCompletion(ctx.userId);
  revalidatePath("/student/profile");
  return { ok: true, message: "Project added." };
}

export async function addAchievementAction(
  _prev: ProfileActionResult,
  formData: FormData
): Promise<ProfileActionResult> {
  const ctx = await requirePortalAccess("student");
  const parsed = achievementSchema.safeParse({
    title: formData.get("title"),
    category: formData.get("category") ?? "hackathon",
    issuer: formData.get("issuer") ?? "",
    achievedAt: formData.get("achievedAt") ?? "",
    description: formData.get("description") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid achievement details.",
    };
  }

  const d = parsed.data;
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("achievements").insert({
    student_id: ctx.userId,
    title: d.title,
    category: d.category,
    issuer: d.issuer || null,
    achieved_at: d.achievedAt || null,
    description: d.description || null,
  });

  if (error) return { ok: false, message: error.message };

  await recomputeProfileCompletion(ctx.userId);
  revalidatePath("/student/profile");
  revalidatePath("/student");
  return { ok: true, message: "Achievement added." };
}

export async function updatePassportSettingsAction(
  _prev: ProfileActionResult,
  formData: FormData
): Promise<ProfileActionResult> {
  const ctx = await requirePortalAccess("student");

  const parsed = passportSettingsSchema.safeParse({
    passportPublic: formData.get("passportPublic") === "on",
    passportSlug: formData.get("passportSlug"),
    visibleSections: {
      education: formData.get("sec_education") === "on",
      skills: formData.get("sec_skills") === "on",
      projects: formData.get("sec_projects") === "on",
      certifications: formData.get("sec_certifications") === "on",
      achievements: formData.get("sec_achievements") === "on",
      internships: formData.get("sec_internships") === "on",
    },
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid Career Passport settings.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("student_profiles").upsert(
    {
      user_id: ctx.userId,
      passport_public: parsed.data.passportPublic,
      passport_slug: parsed.data.passportSlug,
      passport_visible_sections: parsed.data.visibleSections,
    },
    { onConflict: "user_id" }
  );

  if (error) {
    if (error.code === "23505") {
      return {
        ok: false,
        message: "That Career Passport URL slug is already in use.",
      };
    }
    return { ok: false, message: error.message };
  }

  revalidatePath("/student/profile");
  return { ok: true, message: "Digital Career Passport settings updated." };
}

/**
 * Persist student-reviewed and confirmed AI-extracted items into their profile.
 */
export async function applyExtractedProfileDataAction(payload: {
  skills: string[];
  institution?: string | null;
  degree?: string | null;
  certifications: Array<{ title: string; issuer: string }>;
  projects: Array<{ title: string; summary: string }>;
  achievements: string[];
}): Promise<ProfileActionResult> {
  const ctx = await requirePortalAccess("student");
  const validated = extractedDocumentPayloadSchema.safeParse(payload);
  if (!validated.success) {
    return { ok: false, message: "Invalid extracted data payload." };
  }

  const supabase = await createSupabaseServerClient();
  const d = validated.data;

  if (d.institution || d.degree) {
    const updatePatch: Record<string, string> = {};
    if (d.institution) updatePatch.institution = d.institution;
    if (d.degree) updatePatch.degree = d.degree;
    await supabase
      .from("student_profiles")
      .upsert({ user_id: ctx.userId, ...updatePatch }, { onConflict: "user_id" });
  }

  if (d.skills.length > 0) {
    await supabase.from("student_skills").upsert(
      d.skills.map((skillName) => ({
        student_id: ctx.userId,
        skill_name: skillName.trim(),
        normalized_name: normalizeSkillName(skillName),
        category: "technical",
        proficiency_level: "intermediate",
        source: "ai_extracted",
      })),
      { onConflict: "student_id,normalized_name" }
    );
  }

  if (d.certifications.length > 0) {
    await supabase.from("certifications").insert(
      d.certifications.map((c) => ({
        student_id: ctx.userId,
        title: c.title.trim(),
        issuing_organization: c.issuer?.trim() || "Self-reported",
      }))
    );
  }

  if (d.projects.length > 0) {
    await supabase.from("projects").insert(
      d.projects.map((p) => ({
        student_id: ctx.userId,
        title: p.title.trim(),
        summary: p.summary?.trim() || "Extracted from uploaded document",
      }))
    );
  }

  if (d.achievements.length > 0) {
    await supabase.from("achievements").insert(
      d.achievements.map((title) => ({
        student_id: ctx.userId,
        title: title.trim(),
        category: "award",
      }))
    );
  }

  await recomputeProfileCompletion(ctx.userId);
  revalidatePath("/student/profile");
  revalidatePath("/student");
  return {
    ok: true,
    message: "Confirmed items saved to your academic profile.",
  };
}
