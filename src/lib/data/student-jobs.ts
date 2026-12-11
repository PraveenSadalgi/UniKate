import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  evaluateJobCompatibility,
  type CompatibilityBreakdown,
  type JobMatchingStudentInput,
} from "@/lib/matching/compatibility";
import type { ApplicationStatus, DocumentRow, JobRow } from "@/types/database";

export interface RecommendedJobView {
  job: JobRow;
  company: {
    id: string;
    name: string;
    logo_url: string | null;
    industry: string | null;
    is_verified: boolean;
  };
  eligibleCourses: Array<{ degree: string; specialization: string | null }>;
  requiredSkills: Array<{ skillName: string; isMandatory: boolean }>;
  compatibility: CompatibilityBreakdown;
  isSaved: boolean;
  existingApplicationStatus: ApplicationStatus | null;
}

export interface StudentJobsBundle {
  jobs: RecommendedJobView[];
  vaultDocuments: DocumentRow[];
}

export async function buildStudentMatchingInput(
  studentId: string
): Promise<{ input: JobMatchingStudentInput; documents: DocumentRow[] }> {
  const supabase = await createSupabaseServerClient();

  const [spRes, skillsRes, projRes, internRes, certRes, docsRes] =
    await Promise.all([
      supabase
        .from("student_profiles")
        .select("*")
        .eq("user_id", studentId)
        .maybeSingle(),
      supabase
        .from("student_skills")
        .select("skill_name")
        .eq("student_id", studentId),
      supabase
        .from("projects")
        .select("tech_stack")
        .eq("student_id", studentId),
      supabase
        .from("internships")
        .select("start_date, end_date, is_current")
        .eq("student_id", studentId),
      supabase
        .from("certifications")
        .select("title, skills_covered")
        .eq("student_id", studentId),
      supabase
        .from("documents")
        .select("*")
        .eq("student_id", studentId)
        .order("created_at", { ascending: false }),
    ]);

  const sp = spRes.data;
  const docs = (docsRes.data ?? []) as DocumentRow[];

  let internshipMonths = 0;
  for (const row of internRes.data ?? []) {
    const start = new Date(row.start_date as string).getTime();
    const end = row.is_current || !row.end_date
      ? Date.now()
      : new Date(row.end_date as string).getTime();
    if (Number.isFinite(start) && Number.isFinite(end) && end > start) {
      internshipMonths += Math.max(
        1,
        Math.round((end - start) / (1000 * 60 * 60 * 24 * 30))
      );
    }
  }

  return {
    documents: docs,
    input: {
      degree: (sp?.degree as string | null) ?? null,
      specialization: (sp?.specialization as string | null) ?? null,
      graduationYear: (sp?.graduation_year as number | null) ?? null,
      cgpa: sp?.cgpa !== null && sp?.cgpa !== undefined ? Number(sp.cgpa) : null,
      percentage:
        sp?.percentage !== null && sp?.percentage !== undefined
          ? Number(sp.percentage)
          : null,
      skills: (skillsRes.data ?? []).map((s) => s.skill_name as string),
      projectTechStacks: (projRes.data ?? []).map(
        (p) => (p.tech_stack as string[]) ?? []
      ),
      projectCount: (projRes.data ?? []).length,
      internshipMonths,
      certifications: (certRes.data ?? []).map((c) => ({
        title: c.title as string,
        skillsCovered: (c.skills_covered as string[]) ?? [],
      })),
      careerInterests: (sp?.career_interests as string[]) ?? [],
      preferredRoles: (sp?.preferred_roles as string[]) ?? [],
      preferredLocations: (sp?.preferred_locations as string[]) ?? [],
      hasResume: docs.some((d) => d.category === "resume"),
    },
  };
}

export async function loadRecommendedJobsForStudent(
  studentId: string
): Promise<StudentJobsBundle> {
  const supabase = await createSupabaseServerClient();

  const [{ input: studentInput, documents }, jobsRes, savedRes, appsRes] =
    await Promise.all([
      buildStudentMatchingInput(studentId),
      supabase
        .from("jobs")
        .select(
          "*, company:companies(id, name, logo_url, industry, is_verified), eligible_courses:job_eligible_courses(degree, specialization), required_skills:job_required_skills(skill_name, is_mandatory)"
        )
        .eq("status", "published")
        .order("published_at", { ascending: false }),
      supabase
        .from("saved_jobs")
        .select("job_id")
        .eq("student_id", studentId),
      supabase
        .from("applications")
        .select("job_id, status")
        .eq("student_id", studentId),
    ]);

  const savedSet = new Set((savedRes.data ?? []).map((s) => s.job_id as string));
  const appMap = new Map<string, ApplicationStatus>(
    (appsRes.data ?? []).map((a) => [a.job_id as string, a.status as ApplicationStatus])
  );

  const results: RecommendedJobView[] = [];
  const compatUpserts: Array<Record<string, unknown>> = [];

  for (const row of jobsRes.data ?? []) {
    const companyRel = Array.isArray(row.company) ? row.company[0] : row.company;
    const eligibleCourses = (
      (row.eligible_courses ?? []) as Array<{
        degree: string;
        specialization: string | null;
      }>
    ).map((c) => ({ degree: c.degree, specialization: c.specialization ?? null }));

    const requiredSkills = (
      (row.required_skills ?? []) as Array<{
        skill_name: string;
        is_mandatory: boolean;
      }>
    ).map((s) => ({ skillName: s.skill_name, isMandatory: s.is_mandatory }));

    const compatibility = evaluateJobCompatibility(
      {
        id: row.id as string,
        title: row.title as string,
        location: row.location as string,
        workplaceType: row.workplace_type,
        minCgpa:
          row.min_cgpa !== null && row.min_cgpa !== undefined
            ? Number(row.min_cgpa)
            : null,
        minPercentage:
          row.min_percentage !== null && row.min_percentage !== undefined
            ? Number(row.min_percentage)
            : null,
        minExperienceYears: Number(row.min_experience_years ?? 0),
        eligibleGraduationYears:
          (row.eligible_graduation_years as number[]) ?? [],
        applicationDeadline: (row.application_deadline as string | null) ?? null,
        eligibleCourses,
        requiredSkills,
      },
      studentInput
    );

    compatUpserts.push({
      job_id: row.id,
      student_id: studentId,
      is_eligible: compatibility.isEligible,
      eligibility_failures: compatibility.eligibilityFailures,
      total_score: compatibility.totalScore,
      technical_skill_score: compatibility.technicalSkillScore,
      education_score: compatibility.educationScore,
      project_resume_score: compatibility.projectResumeScore,
      certification_score: compatibility.certificationScore,
      career_interest_score: compatibility.careerInterestScore,
      matched_skills: compatibility.matchedSkills,
      missing_skills: compatibility.missingSkills,
      explanation: compatibility.explanation,
      computed_at: new Date().toISOString(),
    });

    results.push({
      job: row as JobRow,
      company: (companyRel as RecommendedJobView["company"]) ?? {
        id: row.company_id as string,
        name: "Company",
        logo_url: null,
        industry: null,
        is_verified: false,
      },
      eligibleCourses,
      requiredSkills,
      compatibility,
      isSaved: savedSet.has(row.id as string),
      existingApplicationStatus: appMap.get(row.id as string) ?? null,
    });
  }

  // Persist deterministic compatibility breakdown for recruiter transparency
  if (compatUpserts.length > 0 && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const admin = createSupabaseAdminClient();
    await admin
      .from("job_compatibility_results")
      .upsert(compatUpserts, { onConflict: "job_id,student_id" });
  }

  results.sort((a, b) => {
    if (a.compatibility.isEligible !== b.compatibility.isEligible) {
      return a.compatibility.isEligible ? -1 : 1;
    }
    return b.compatibility.totalScore - a.compatibility.totalScore;
  });

  return { jobs: results, vaultDocuments: documents };
}

export interface StudentApplicationItem {
  id: string;
  job_id: string;
  jobTitle: string;
  companyName: string;
  location: string;
  status: ApplicationStatus;
  cover_letter: string | null;
  resumeTitle: string | null;
  submitted_at: string;
  updated_at: string;
  history: Array<{
    id: string;
    from_status: string | null;
    to_status: string;
    note: string | null;
    created_at: string;
  }>;
}

export async function loadStudentApplications(
  studentId: string
): Promise<StudentApplicationItem[]> {
  const supabase = await createSupabaseServerClient();
  const { data: apps } = await supabase
    .from("applications")
    .select(
      "id, job_id, status, cover_letter, submitted_at, updated_at, job:jobs(title, location, company:companies(name)), resume:documents(title)"
    )
    .eq("student_id", studentId)
    .order("submitted_at", { ascending: false });

  const appRows = apps ?? [];
  if (appRows.length === 0) return [];

  const appIds = appRows.map((a) => a.id as string);
  const { data: historyRows } = await supabase
    .from("application_status_history")
    .select("id, application_id, from_status, to_status, note, created_at")
    .in("application_id", appIds)
    .order("created_at", { ascending: true });

  return appRows.map((a) => {
    const jobRel = Array.isArray(a.job) ? a.job[0] : a.job;
    const compRel = jobRel?.company
      ? Array.isArray(jobRel.company)
        ? jobRel.company[0]
        : jobRel.company
      : null;
    const resRel = Array.isArray(a.resume) ? a.resume[0] : a.resume;

    return {
      id: a.id as string,
      job_id: a.job_id as string,
      jobTitle: (jobRel as { title?: string } | null)?.title ?? "Job",
      companyName: (compRel as { name?: string } | null)?.name ?? "Company",
      location: (jobRel as { location?: string } | null)?.location ?? "",
      status: a.status as ApplicationStatus,
      cover_letter: (a.cover_letter as string | null) ?? null,
      resumeTitle: (resRel as { title?: string } | null)?.title ?? null,
      submitted_at: a.submitted_at as string,
      updated_at: a.updated_at as string,
      history: (historyRows ?? [])
        .filter((h) => h.application_id === a.id)
        .map((h) => ({
          id: h.id as string,
          from_status: (h.from_status as string | null) ?? null,
          to_status: h.to_status as string,
          note: (h.note as string | null) ?? null,
          created_at: h.created_at as string,
        })),
    };
  });
}
