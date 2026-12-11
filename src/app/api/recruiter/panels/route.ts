import { NextResponse } from "next/server";
import { getAuthContext, hasActiveCompanyAccess } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createPanelSchema } from "@/lib/validation/interviews";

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
  const parsed = createPanelSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid panel payload." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const supabase = await createSupabaseServerClient();

  const { data: panel, error } = await supabase
    .from("interview_panels")
    .insert({
      company_id: companyId,
      job_id: d.jobId ?? null,
      title: d.title,
      default_duration_minutes: d.defaultDurationMinutes,
      instructions: d.instructions || null,
      created_by: ctx.userId,
    })
    .select("*")
    .single();

  if (error || !panel) {
    return NextResponse.json(
      { error: error?.message ?? "Failed to create panel." },
      { status: 500 }
    );
  }

  const uniqueMembers = Array.from(new Set(d.memberUserIds));
  await supabase.from("panel_members").insert(
    uniqueMembers.map((uid, idx) => ({
      panel_id: panel.id,
      user_id: uid,
      role_in_panel: idx === 0 ? "lead" : "interviewer",
    }))
  );

  return NextResponse.json({ panel }, { status: 201 });
}
