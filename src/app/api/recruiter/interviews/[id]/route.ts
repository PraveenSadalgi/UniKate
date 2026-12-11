import { NextResponse } from "next/server";
import { getAuthContext, hasActiveCompanyAccess } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { rescheduleInterviewSchema } from "@/lib/validation/interviews";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "recruiter") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as
    | {
        action?: string;
        scheduledStart?: string;
        durationMinutes?: number;
        reason?: string;
      }
    | null;

  if (!body?.action) {
    return NextResponse.json({ error: "Action is required." }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: session } = await supabase
    .from("interview_sessions")
    .select("*, job:jobs(title)")
    .eq("id", id)
    .maybeSingle();

  if (!session) {
    return NextResponse.json({ error: "Interview session not found." }, { status: 404 });
  }

  const companyId = session.company_id as string;
  const isAuthorizedManager = hasActiveCompanyAccess(ctx, companyId, [
    "company_owner",
    "hiring_manager",
  ]);
  const isAssignedInterviewer =
    hasActiveCompanyAccess(ctx, companyId, ["interviewer"]) &&
    session.primary_interviewer_id === ctx.userId;

  if (!isAuthorizedManager && !isAssignedInterviewer) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = createSupabaseAdminClient();
  const jobRel = Array.isArray(session.job) ? session.job[0] : session.job;
  const jobTitle = (jobRel as { title?: string } | null)?.title ?? "your interview";

  if (body.action === "admit") {
    const { data: admitted, error } = await supabase.rpc(
      "admit_interview_candidate",
      { p_session_id: id }
    );
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await admin
      .from("applications")
      .update({ status: "interviewing" })
      .eq("id", session.application_id);

    await admin.from("notifications").insert({
      user_id: session.student_id,
      type: "interview_queue_update",
      title: `You have been admitted: ${jobTitle}`,
      body: "The interviewer has admitted you. Join the video interview room now.",
      action_url: `/interview/${id}`,
    });

    return NextResponse.json({ session: admitted });
  }

  if (body.action === "up_next") {
    const { data: updated, error } = await supabase
      .from("interview_sessions")
      .update({ status: "up_next" })
      .eq("id", id)
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await admin.from("notifications").insert({
      user_id: session.student_id,
      type: "interview_queue_update",
      title: "You are Up Next!",
      body: `Please keep your camera and microphone ready for ${jobTitle}.`,
      action_url: "/student/interviews",
    });
    return NextResponse.json({ session: updated });
  }

  if (body.action === "complete") {
    const { data: updated, error } = await supabase
      .from("interview_sessions")
      .update({ status: "completed", ended_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ session: updated });
  }

  if (body.action === "no_show") {
    const { data: updated, error } = await supabase
      .from("interview_sessions")
      .update({ status: "no_show" })
      .eq("id", id)
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ session: updated });
  }

  if (body.action === "cancel") {
    if (!isAuthorizedManager) {
      return NextResponse.json(
        { error: "Only Company Owners or Hiring Managers can cancel sessions." },
        { status: 403 }
      );
    }
    const { data: updated, error } = await supabase
      .from("interview_sessions")
      .update({ status: "cancelled" })
      .eq("id", id)
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await admin.from("notifications").insert({
      user_id: session.student_id,
      type: "interview_rescheduled",
      title: `Interview Cancelled: ${jobTitle}`,
      body: "Your scheduled interview has been cancelled by the recruiting team.",
      action_url: "/student/interviews",
    });

    return NextResponse.json({ session: updated });
  }

  if (body.action === "reschedule") {
    if (!isAuthorizedManager) {
      return NextResponse.json(
        { error: "Only Company Owners or Hiring Managers can reschedule sessions." },
        { status: 403 }
      );
    }
    const parsed = rescheduleInterviewSchema.safeParse({
      scheduledStart: body.scheduledStart,
      durationMinutes: body.durationMinutes ?? session.duration_minutes,
      reason: body.reason,
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid reschedule details." },
        { status: 400 }
      );
    }

    const startMs = new Date(parsed.data.scheduledStart).getTime();
    const endIso = new Date(
      startMs + parsed.data.durationMinutes * 60_000
    ).toISOString();

    const { data: updated, error } = await supabase
      .from("interview_sessions")
      .update({
        scheduled_start: new Date(startMs).toISOString(),
        scheduled_end: endIso,
        duration_minutes: parsed.data.durationMinutes,
        status: "rescheduled",
        reschedule_reason: parsed.data.reason,
      })
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      const isConflict =
        error.code === "23P01" || error.message.toLowerCase().includes("overlap");
      return NextResponse.json(
        {
          error: isConflict
            ? "New slot conflicts with an existing interview for the interviewer or candidate."
            : error.message,
        },
        { status: isConflict ? 409 : 500 }
      );
    }

    await admin.from("notifications").insert({
      user_id: session.student_id,
      type: "interview_rescheduled",
      title: `Interview Rescheduled: ${jobTitle}`,
      body: `Moved to ${new Date(startMs).toLocaleString()}. Reason: ${parsed.data.reason}`,
      action_url: "/student/interviews",
    });

    return NextResponse.json({ session: updated });
  }

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}
