import { NextResponse } from "next/server";
import { getAuthContext, isSupabaseConfigured } from "@/lib/auth/session";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase environment variables are not configured." },
      { status: 503 }
    );
  }

  const ctx = await getAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    userId: ctx.userId,
    email: ctx.email,
    profile: ctx.profile,
    memberships: ctx.memberships,
  });
}
