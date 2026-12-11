import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const toggleSchema = z.object({
  jobId: z.string().uuid(),
  save: z.boolean(),
});

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "student") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  if (parsed.data.save) {
    const { error } = await supabase.from("saved_jobs").upsert(
      { student_id: ctx.userId, job_id: parsed.data.jobId },
      { onConflict: "student_id,job_id" }
    );
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ saved: true });
  }

  const { error } = await supabase
    .from("saved_jobs")
    .delete()
    .eq("student_id", ctx.userId)
    .eq("job_id", parsed.data.jobId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ saved: false });
}
