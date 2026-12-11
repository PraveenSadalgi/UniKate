import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { buildStudentMatchingInput } from "@/lib/data/student-jobs";
import { evaluateJobCompatibility } from "@/lib/matching/compatibility";

const applySchema = z.object({
  jobId: z.string().uuid(),
  resumeDocumentId: z.string().uuid().nullable().optional(),
  supportingDocumentIds: z.array(z.string().uuid()).max(10).default([]),
  coverLetter: z.string().trim().max(4000).optional().default(""),
});

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "student") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = applySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid application payload." },
      { status: 400 }
    );
  }

  const { jobId, resumeDocumentId, supportingDocumentIds, coverLetter } =
    parsed.data;
  const supabase = await createSupabaseServerClient();

  const { data: jobRow } = await supabase
    .from("jobs")
    .select(
      "*, eligible_courses:job_eligible_courses(degree, specialization), required_skills:job_required_skills(skill_name, is_mandatory)"
    )
    .eq("id", jobId)
    .eq("status", "published")
    .maybeSingle();

  if (!jobRow) {
    return NextResponse.json(
      { error: "This job posting is not open for applications." },
      { status: 404 }
    );
  }

  // Prevent duplicate applications
  const { data: existingApp } = await supabase
    .from("applications")
    .select("id")
    .eq("job_id", jobId)
    .eq("student_id", ctx.userId)
    .maybeSingle();

  if (existingApp) {
    return NextResponse.json(
      { error: "You have already applied to this position." },
      { status: 409 }
    );
  }

  const { input: studentInput, documents } = await buildStudentMatchingInput(
    ctx.userId
  );

  const compat = evaluateJobCompatibility(
    {
      id: jobRow.id as string,
      title: jobRow.title as string,
      location: jobRow.location as string,
      workplaceType: jobRow.workplace_type,
      minCgpa:
        jobRow.min_cgpa !== null && jobRow.min_cgpa !== undefined
          ? Number(jobRow.min_cgpa)
          : null,
      minPercentage:
        jobRow.min_percentage !== null && jobRow.min_percentage !== undefined
          ? Number(jobRow.min_percentage)
          : null,
      minExperienceYears: Number(jobRow.min_experience_years ?? 0),
      eligibleGraduationYears:
        (jobRow.eligible_graduation_years as number[]) ?? [],
      applicationDeadline: (jobRow.application_deadline as string | null) ?? null,
      eligibleCourses: (
        (jobRow.eligible_courses ?? []) as Array<{
          degree: string;
          specialization: string | null;
        }>
      ).map((c) => ({ degree: c.degree, specialization: c.specialization ?? null })),
      requiredSkills: (
        (jobRow.required_skills ?? []) as Array<{
          skill_name: string;
          is_mandatory: boolean;
        }>
      ).map((s) => ({ skillName: s.skill_name, isMandatory: s.is_mandatory })),
    },
    studentInput
  );

  if (!compat.isEligible) {
    return NextResponse.json(
      {
        error: `Eligibility check failed: ${compat.eligibilityFailures.join(" ")}`,
      },
      { status: 400 }
    );
  }

  const ownedDocIds = new Set(documents.map((d) => d.id));
  if (resumeDocumentId && !ownedDocIds.has(resumeDocumentId)) {
    return NextResponse.json(
      { error: "Selected resume does not belong to your Academic Vault." },
      { status: 403 }
    );
  }

  const docsToGrant = new Set<string>();
  if (resumeDocumentId) docsToGrant.add(resumeDocumentId);
  for (const docId of supportingDocumentIds) {
    if (ownedDocIds.has(docId)) docsToGrant.add(docId);
  }

  const { data: createdApp, error: appErr } = await supabase
    .from("applications")
    .insert({
      job_id: jobId,
      student_id: ctx.userId,
      resume_document_id: resumeDocumentId ?? null,
      cover_letter: coverLetter || null,
      status: "applied",
    })
    .select("*")
    .single();

  if (appErr || !createdApp) {
    return NextResponse.json(
      { error: appErr?.message ?? "Failed to submit application." },
      { status: 500 }
    );
  }

  await supabase.from("application_status_history").insert({
    application_id: createdApp.id,
    from_status: null,
    to_status: "applied",
    changed_by: ctx.userId,
    note: "Application submitted by student",
  });

  if (docsToGrant.size > 0) {
    await supabase.from("document_permissions").insert(
      Array.from(docsToGrant).map((docId) => ({
        document_id: docId,
        student_id: ctx.userId,
        company_id: jobRow.company_id,
        application_id: createdApp.id,
        granted_by: ctx.userId,
      }))
    );
  }

  const admin = createSupabaseAdminClient();
  await admin.from("job_compatibility_results").upsert(
    {
      job_id: jobId,
      student_id: ctx.userId,
      is_eligible: compat.isEligible,
      eligibility_failures: compat.eligibilityFailures,
      total_score: compat.totalScore,
      technical_skill_score: compat.technicalSkillScore,
      education_score: compat.educationScore,
      project_resume_score: compat.projectResumeScore,
      certification_score: compat.certificationScore,
      career_interest_score: compat.careerInterestScore,
      matched_skills: compat.matchedSkills,
      missing_skills: compat.missingSkills,
      explanation: compat.explanation,
      computed_at: new Date().toISOString(),
    },
    { onConflict: "job_id,student_id" }
  );

  // Notify company owners and hiring managers
  const { data: managers } = await admin
    .from("company_members")
    .select("user_id")
    .eq("company_id", jobRow.company_id)
    .eq("is_active", true)
    .in("role", ["company_owner", "hiring_manager"]);

  if ((managers ?? []).length > 0) {
    await admin.from("notifications").insert(
      (managers ?? []).map((m) => ({
        user_id: m.user_id,
        type: "application_update",
        title: `New application for ${jobRow.title}`,
        body: `${ctx.profile.full_name || ctx.email} applied (${compat.totalScore}% compatibility).`,
        action_url: "/recruiter/applications",
      }))
    );
  }

  return NextResponse.json({ application: createdApp }, { status: 201 });
}
