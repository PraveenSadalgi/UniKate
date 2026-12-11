import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { interviewConsentSchema } from "@/lib/validation/integrity";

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
  const parsed = interviewConsentSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid consent payload." },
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

  const admin = createSupabaseAdminClient();
  const { data: consent, error } = await admin
    .from("interview_consent_records")
    .upsert(
      {
        session_id: sessionId,
        student_id: ctx.userId,
        monitoring_consented: parsed.data.monitoringConsented,
        accommodation_requested: parsed.data.accommodationRequested,
        accommodation_notes: parsed.data.accommodationNotes || null,
        consented_at: new Date().toISOString(),
      },
      { onConflict: "session_id,student_id" }
    )
    .select(
      "id, monitoring_consented, accommodation_requested, accommodation_notes, consented_at"
    )
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ consent });
}
