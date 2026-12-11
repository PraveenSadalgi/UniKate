import { io } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { calculateStudentProfileCompletion } from "@/lib/validation/student";
import type { ProfileRow, StudentProfileRow } from "@/types/database";

export interface EducationRecordRow {
  id: string;
  student_id: string;
  level: string;
  institution: string;
  board_or_university: string | null;
  degree: string | null;
  specialization: string | null;
  start_year: number | null;
  end_year: number | null;
  score_value: number | null;
  score_scale: string | null;
  is_current: boolean;
}

export interface StudentSkillRow {
  id: string;
  student_id: string;
  skill_name: string;
  normalized_name: string;
  category: "technical" | "soft" | "tool" | "domain";
  proficiency_level: "beginner" | "intermediate" | "advanced";
  source: string;
}

export interface CertificationRow {
  id: string;
  student_id: string;
  title: string;
  issuing_organization: string;
  issue_date: string | null;
  expiry_date: string | null;
  credential_id: string | null;
  credential_url: string | null;
  skills_covered: string[];
  document_id: string | null;
}

export interface InternshipRow {
  id: string;
  student_id: string;
  company_name: string;
  role_title: string;
  start_date: string;
  end_date: string | null;
  is_current: boolean;
  description: string | null;
  skills_used: string[];
}

export interface ProjectRow {
  id: string;
  student_id: string;
  title: string;
  summary: string;
  tech_stack: string[];
  repository_url: string | null;
  live_url: string | null;
  highlights: string[];
}

export interface AchievementRow {
  id: string;
  student_id: string;
  title: string;
  category: "hackathon" | "competition" | "award" | "publication" | "leadership";
  issuer: string | null;
  achieved_at: string | null;
  description: string | null;
}

export interface FullStudentProfile {
  profile: ProfileRow;
  studentProfile: StudentProfileRow | null;
  education: EducationRecordRow[];
  skills: StudentSkillRow[];
  certifications: CertificationRow[];
  internships: InternshipRow[];
  projects: ProjectRow[];
  achievements: AchievementRow[];
  documentCount: number;
}

export async function loadFullStudentProfile(
  studentId: string
): Promise<FullStudentProfile | null> {
  const supabase = await createSupabaseServerClient();

  const [
    profileRes,
    studentRes,
    eduRes,
    skillsRes,
    certsRes,
    internRes,
    projRes,
    achRes,
    docsCountRes,
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", studentId).maybeSingle(),
    supabase
      .from("student_profiles")
      .select("*")
      .eq("user_id", studentId)
      .maybeSingle(),
    supabase
      .from("education_records")
      .select("*")
      .eq("student_id", studentId)
      .order("end_year", { ascending: false }),
    supabase
      .from("student_skills")
      .select("*")
      .eq("student_id", studentId)
      .order("created_at", { ascending: false }),
    supabase
      .from("certifications")
      .select("*")
      .eq("student_id", studentId)
      .order("issue_date", { ascending: false }),
    supabase
      .from("internships")
      .select("*")
      .eq("student_id", studentId)
      .order("start_date", { ascending: false }),
    supabase
      .from("projects")
      .select("*")
      .eq("student_id", studentId)
      .order("created_at", { ascending: false }),
    supabase
      .from("achievements")
      .select("*")
      .eq("student_id", studentId)
      .order("achieved_at", { ascending: false }),
    supabase
      .from("documents")
      .select("id", { count: "exact", head: true })
      .eq("student_id", studentId),
  ]);

  if (!profileRes.data) return null;

  return {
    profile: profileRes.data as ProfileRow,
    studentProfile: (studentRes.data as StudentProfileRow | null) ?? null,
    education: (eduRes.data ?? []) as EducationRecordRow[],
    skills: (skillsRes.data ?? []) as StudentSkillRow[],
    certifications: (certsRes.data ?? []) as CertificationRow[],
    internships: (internRes.data ?? []) as InternshipRow[],
    projects: (projRes.data ?? []) as ProjectRow[],
    achievements: (achRes.data ?? []) as AchievementRow[],
    documentCount: docsCountRes.count ?? 0,
  };
}

export async function recomputeProfileCompletion(
  studentId: string
): Promise<number> {
  const full = await loadFullStudentProfile(studentId);
  if (!full) return 0;

  const score = calculateStudentProfileCompletion({
    fullName: full.profile.full_name,
    institution: full.studentProfile?.institution,
    degree: full.studentProfile?.degree,
    graduationYear: full.studentProfile?.graduation_year,
    cgpa: full.studentProfile?.cgpa,
    percentage: full.studentProfile?.percentage,
    headline: full.studentProfile?.headline,
    githubOrLinkedin: Boolean(
      full.studentProfile?.github_url || full.studentProfile?.linkedin_url
    ),
    skillsCount: full.skills.length,
    educationCount: full.education.length,
    projectsCount: full.projects.length,
    documentsCount: full.documentCount,
  });

  const supabase = await createSupabaseServerClient();
  await supabase
    .from("student_profiles")
    .upsert(
      { user_id: studentId, profile_completion_score: score },
      { onConflict: "user_id" }
    );

  return score;
}

export interface PublicCareerPassport {
  fullName: string;
  avatarUrl: string | null;
  headline: string | null;
  bio: string | null;
  institution: string | null;
  university: string | null;
  degree: string | null;
  specialization: string | null;
  graduationYear: number | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  portfolioUrl: string | null;
  careerInterests: string[];
  visibleSections: Record<string, boolean>;
  education: EducationRecordRow[];
  skills: StudentSkillRow[];
  certifications: CertificationRow[];
  internships: InternshipRow[];
  projects: ProjectRow[];
  achievements: AchievementRow[];
}

/**
 * Load a student's selectively shared Digital Career Passport by slug.
 * Never exposes email, phone, or private vault documents.
 */
export async function loadPublicCareerPassport(
  slug: string
): Promise<PublicCareerPassport | null> {
  await io();
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    return null;
  }

  const admin = createSupabaseAdminClient();
  const { data: sp } = await admin
    .from("student_profiles")
    .select("*")
    .eq("passport_slug", slug.trim().toLowerCase())
    .eq("passport_public", true)
    .maybeSingle();

  if (!sp) return null;

  const studentId = sp.user_id as string;
  const visible = (sp.passport_visible_sections ?? {}) as Record<string, boolean>;

  const [profileRes, eduRes, skillsRes, certsRes, internRes, projRes, achRes] =
    await Promise.all([
      admin
        .from("profiles")
        .select("full_name, avatar_url")
        .eq("id", studentId)
        .maybeSingle(),
      visible.education !== false
        ? admin
            .from("education_records")
            .select("*")
            .eq("student_id", studentId)
            .order("end_year", { ascending: false })
        : Promise.resolve({ data: [] }),
      visible.skills !== false
        ? admin.from("student_skills").select("*").eq("student_id", studentId)
        : Promise.resolve({ data: [] }),
      visible.certifications !== false
        ? admin
            .from("certifications")
            .select("id, student_id, title, issuing_organization, issue_date, expiry_date, credential_id, credential_url, skills_covered")
            .eq("student_id", studentId)
        : Promise.resolve({ data: [] }),
      visible.internships !== false
        ? admin
            .from("internships")
            .select("*")
            .eq("student_id", studentId)
            .order("start_date", { ascending: false })
        : Promise.resolve({ data: [] }),
      visible.projects !== false
        ? admin.from("projects").select("*").eq("student_id", studentId)
        : Promise.resolve({ data: [] }),
      visible.achievements !== false
        ? admin.from("achievements").select("*").eq("student_id", studentId)
        : Promise.resolve({ data: [] }),
    ]);

  return {
    fullName: (profileRes.data?.full_name as string | undefined) ?? "UniKate Student",
    avatarUrl: (profileRes.data?.avatar_url as string | null) ?? null,
    headline: (sp.headline as string | null) ?? null,
    bio: (sp.bio as string | null) ?? null,
    institution: (sp.institution as string | null) ?? null,
    university: (sp.university as string | null) ?? null,
    degree: (sp.degree as string | null) ?? null,
    specialization: (sp.specialization as string | null) ?? null,
    graduationYear: (sp.graduation_year as number | null) ?? null,
    githubUrl: (sp.github_url as string | null) ?? null,
    linkedinUrl: (sp.linkedin_url as string | null) ?? null,
    portfolioUrl: (sp.portfolio_url as string | null) ?? null,
    careerInterests: (sp.career_interests as string[]) ?? [],
    visibleSections: visible,
    education: (eduRes.data ?? []) as EducationRecordRow[],
    skills: (skillsRes.data ?? []) as StudentSkillRow[],
    certifications: (certsRes.data ?? []).map((c) => ({
      ...(c as Omit<CertificationRow, "document_id">),
      document_id: null,
    })),
    internships: (internRes.data ?? []) as InternshipRow[],
    projects: (projRes.data ?? []) as ProjectRow[],
    achievements: (achRes.data ?? []) as AchievementRow[],
  };
}
