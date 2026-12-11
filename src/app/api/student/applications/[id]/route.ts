import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "student") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();

  const { data: appRow } = await supabase
    .from("applications")
    .select("id, status")
    .eq("id", id)
    .eq("student_id", ctx.userId)
    .maybeSingle();

  if (!appRow) {
    return NextResponse.json({ error: "Application not found." }, { status: 404 });
  }

  if (["selected", "rejected", "withdrawn"].includes(appRow.status as string)) {
    return NextResponse.json(
      { error: `Cannot withdraw an application with status ${appRow.status}.` },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("applications")
    .update({ status: "withdrawn" })
    .eq("id", id)
    .eq("student_id", ctx.userId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await supabase.from("application_status_history").insert({
    application_id: id,
    from_status: appRow.status,
    to_status: "withdrawn",
    changed_by: ctx.userId,
    note: "Withdrawn by student",
  });

  return NextResponse.json({ status: "withdrawn" });
}
