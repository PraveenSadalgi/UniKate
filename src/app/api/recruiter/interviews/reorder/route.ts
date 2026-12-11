import { NextResponse } from "next/server";
import { getAuthContext, hasActiveCompanyAccess } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { queueReorderSchema } from "@/lib/validation/interviews";

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "recruiter") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const companyId = ctx.memberships[0]?.company_id ?? "";
  if (!companyId || !hasActiveCompanyAccess(ctx, companyId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = queueReorderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid queue order." }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const ids = parsed.data.sessionIdsInOrder;

  for (let idx = 0; idx < ids.length; idx++) {
    await supabase
      .from("interview_sessions")
      .update({ queue_position: idx + 1 })
      .eq("id", ids[idx]!)
      .eq("company_id", companyId);
  }

  return NextResponse.json({ reordered: true });
}
