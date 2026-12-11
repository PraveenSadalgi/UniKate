import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/session";
import { isAuthorizedSessionParticipant } from "@/lib/data/interview-room";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { integrityEventSchema } from "@/lib/validation/integrity";

export async function GET(
  _request: Request,
  context: { params: Promise<{ sessionId: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { sessionId } = await context.params;
  const supabase = await createSupabaseServerClient();
  const { data: session } = await supabase
    .from("interview_sessions")
    .select("id, company_id, student_id, primary_interviewer_id")
    .eq("id", sessionId)
    .maybeSingle();

  if (!session) {
    return NextResponse.json({ error: "Session not found." }, { status: 404 });
  }

  const role = isAuthorizedSessionParticipant(ctx, {
    company_id: session.company_id as string,
    student_id: session.student_id as string,
    primary_interviewer_id: session.primary_interviewer_id as string,
  });

  if (!role) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: events, error } = await supabase
    .from("integrity_events")
    .select(
      "id, session_id, student_id, event_type, occurred_at, duration_seconds, metadata"
    )
    .eq("session_id", sessionId)
    .order("occurred_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ events: events ?? [] });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ sessionId: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "student") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { sessionId } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = integrityEventSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid integrity event." },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data: session } = await supabase
    .from("interview_sessions")
    .select("id, student_id, status")
    .eq("id", sessionId)
    .maybeSingle();

  if (!session || session.student_id !== ctx.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (session.status !== "in_progress") {
    return NextResponse.json(
      { error: "Integrity events are only logged while the interview is in progress." },
      { status: 409 }
    );
  }

  const { data: consent } = await supabase
    .from("interview_consent_records")
    .select("monitoring_consented")
    .eq("session_id", sessionId)
    .eq("student_id", ctx.userId)
    .maybeSingle();

  if (!consent?.monitoring_consented) {
    return NextResponse.json(
      { error: "Monitoring consent has not been granted for this session." },
      { status: 403 }
    );
  }

  const { data: event, error } = await supabase
    .from("integrity_events")
    .insert({
      session_id: sessionId,
      student_id: ctx.userId,
      event_type: parsed.data.eventType,
      duration_seconds: parsed.data.durationSeconds ?? null,
      metadata: parsed.data.metadata ?? {},
    })
    .select(
      "id, session_id, student_id, event_type, occurred_at, duration_seconds, metadata"
    )
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ event }, { status: 201 });
}
