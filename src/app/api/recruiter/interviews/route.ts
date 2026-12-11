import { NextResponse } from "next/server";
import { getAuthContext, hasActiveCompanyAccess } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { loadRecruiterInterviewsData } from "@/lib/data/interviews";
import {
  buildSequentialSlots,
  scheduleInterviewsSchema,
} from "@/lib/validation/interviews";

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "recruiter") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const companyId = ctx.memberships[0]?.company_id ?? "";
  if (!companyId || !hasActiveCompanyAccess(ctx, companyId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const bundle = await loadRecruiterInterviewsData(companyId);
  return NextResponse.json(bundle);
}

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "recruiter") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const companyId = ctx.memberships[0]?.company_id ?? "";
  if (
    !companyId ||
    !hasActiveCompanyAccess(ctx, companyId, ["company_owner", "hiring_manager"])
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = scheduleInterviewsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid scheduling input." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const supabase = await createSupabaseServerClient();

  // Verify interviewer belongs to this company
  const { data: interviewerMember } = await supabase
    .from("company_members")
    .select("user_id")
    .eq("company_id", companyId)
    .eq("user_id", d.primaryInterviewerId)
    .eq("is_active", true)
    .maybeSingle();

  if (!interviewerMember) {
    return NextResponse.json(
      { error: "Selected interviewer is not an active member of your workspace." },
      { status: 400 }
    );
  }

  // Verify selected applications belong to this company's jobs
  const { data: apps } = await supabase
    .from("applications")
    .select("id, job_id, student_id, status, job:jobs!inner(company_id, title)")
    .in("id", d.applicationIds)
    .eq("job.company_id", companyId);

  const validApps = apps ?? [];
  if (validApps.length !== d.applicationIds.length) {
    return NextResponse.json(
      { error: "One or more selected applications do not belong to your company." },
      { status: 403 }
    );
  }

  const slots = buildSequentialSlots(
    d.firstSlotStart,
    validApps.length,
    d.durationMinutes,
    d.bufferMinutes
  );

  const admin = createSupabaseAdminClient();
  const createdSessions: Array<Record<string, unknown>> = [];

  for (let i = 0; i < validApps.length; i++) {
    const app = validApps[i]!;
    const slot = slots[i]!;
    const jobRel = Array.isArray(app.job) ? app.job[0] : app.job;
    const jobTitle = (jobRel as { title?: string } | null)?.title ?? "Role";

    const { data: session, error: insErr } = await supabase
      .from("interview_sessions")
      .insert({
        company_id: companyId,
        job_id: app.job_id,
        application_id: app.id,
        panel_id: d.panelId ?? null,
        student_id: app.student_id,
        primary_interviewer_id: d.primaryInterviewerId,
        scheduled_start: slot.startIso,
        scheduled_end: slot.endIso,
        duration_minutes: d.durationMinutes,
        status: "scheduled",
        queue_position: slot.queuePosition,
        instructions: d.instructions || null,
        created_by: ctx.userId,
      })
      .select("*")
      .single();

    if (insErr || !session) {
      const isConflict =
        insErr?.code === "23P01" ||
        insErr?.message.toLowerCase().includes("overlap") ||
        insErr?.message.toLowerCase().includes("exclusion");
      return NextResponse.json(
        {
          error: isConflict
            ? `Schedule conflict detected for slot ${new Date(slot.startIso).toLocaleString()}. Choose a non-overlapping time or interviewer.`
            : insErr?.message ?? "Failed to schedule interview.",
        },
        { status: isConflict ? 409 : 500 }
      );
    }

    createdSessions.push(session);

    await supabase
      .from("applications")
      .update({ status: "interview_scheduled" })
      .eq("id", app.id);

    await supabase.from("application_status_history").insert({
      application_id: app.id,
      from_status: app.status,
      to_status: "interview_scheduled",
      changed_by: ctx.userId,
      note: `Interview scheduled for ${new Date(slot.startIso).toLocaleString()}`,
    });

    await admin.from("notifications").insert({
      user_id: app.student_id,
      type: "interview_scheduled",
      title: `Interview Scheduled: ${jobTitle}`,
      body: `Your interview is scheduled for ${new Date(slot.startIso).toLocaleString()}. Open Interviews to check in when ready.`,
      action_url: "/student/interviews",
    });
  }

  return NextResponse.json({ sessions: createdSessions }, { status: 201 });
}
