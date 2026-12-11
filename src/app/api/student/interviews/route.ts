import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/session";
import { loadStudentInterviewsData } from "@/lib/data/interviews";

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "student") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const interviews = await loadStudentInterviewsData(ctx.userId);
  return NextResponse.json({ interviews });
}
