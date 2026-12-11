import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/session";
import { isAuthorizedSessionParticipant } from "@/lib/data/interview-room";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { buildRtcConfiguration } from "@/lib/webrtc/ice-config";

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

  const config = buildRtcConfiguration({
    stunUrlsRaw: process.env.NEXT_PUBLIC_STUN_URLS,
    turnUrlsRaw: process.env.NEXT_PUBLIC_TURN_URLS,
    turnUsername: process.env.TURN_USERNAME,
    turnCredential: process.env.TURN_CREDENTIAL,
  });

  return NextResponse.json(config);
}
