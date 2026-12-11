import { NextResponse } from "next/server";
import { getAuthContext, hasActiveCompanyAccess } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { interviewFeedbackSchema } from "@/lib/validation/integrity";

export async function POST(
  request: Request,
  context: { params: Promise<{ sessionId: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "recruiter") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { sessionId } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = interviewFeedbackSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid feedback payload." },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data: session } = await supabase
    .from("interview_sessions")
    .select(
      "id, company_id, student_id, primary_interviewer_id, job:jobs(title)"
    )
    .eq("id", sessionId)
    .maybeSingle();

  if (!session) {
    return NextResponse.json({ error: "Session not found." }, { status: 404 });
  }

  const companyId = session.company_id as string;
  const isManager = hasActiveCompanyAccess(ctx, companyId, [
    "company_owner",
    "hiring_manager",
  ]);
  const isAssignedInterviewer =
    hasActiveCompanyAccess(ctx, companyId, ["interviewer"]) &&
    session.primary_interviewer_id === ctx.userId;

  if (!isManager && !isAssignedInterviewer) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: feedback, error } = await supabase
    .from("interview_feedback")
    .upsert(
      {
        session_id: sessionId,
        interviewer_id: ctx.userId,
        technical_score: parsed.data.technicalScore ?? null,
        communication_score: parsed.data.communicationScore ?? null,
        problem_solving_score: parsed.data.problemSolvingScore ?? null,
        strengths: parsed.data.strengths || null,
        areas_for_improvement: parsed.data.areasForImprovement || null,
        internal_remarks: parsed.data.internalRemarks || null,
        recommendation: parsed.data.recommendation,
        share_with_student: parsed.data.shareWithStudent,
        student_visible_feedback:
          parsed.data.studentVisibleFeedback || null,
        suggested_learning_topics: parsed.data.suggestedLearningTopics,
        submitted_at: new Date().toISOString(),
      },
      { onConflict: "session_id" }
    )
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (parsed.data.shareWithStudent) {
    const admin = createSupabaseAdminClient();
    const jobRel = Array.isArray(session.job) ? session.job[0] : session.job;
    const jobTitle = (jobRel as { title?: string } | null)?.title ?? "your interview";
    await admin.from("notifications").insert({
      user_id: session.student_id,
      type: "interview_result",
      title: `Interview feedback shared: ${jobTitle}`,
      body:
        parsed.data.suggestedLearningTopics.length > 0
          ? `Your interviewer shared feedback and ${parsed.data.suggestedLearningTopics.length} suggested learning topic(s).`
          : "Your interviewer has shared structured feedback for your session.",
      action_url: "/student/interviews",
    });
  }

  return NextResponse.json({ feedback });
}
