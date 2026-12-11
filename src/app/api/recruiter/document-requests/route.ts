import { NextResponse } from "next/server";
import { getAuthContext, hasActiveCompanyAccess } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { documentAccessRequestCreateSchema } from "@/lib/validation/recruiter";

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "recruiter") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const primaryCompany = ctx.memberships[0];
  if (
    !primaryCompany ||
    !hasActiveCompanyAccess(ctx, primaryCompany.company_id, [
      "company_owner",
      "hiring_manager",
    ])
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = documentAccessRequestCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid access request." },
      { status: 400 }
    );
  }

  const { studentId, applicationId, documentId, requestedCategory, purpose, expiresInDays } =
    parsed.data;

  if (!documentId && !requestedCategory) {
    return NextResponse.json(
      { error: "Specify either a document ID or requested document category." },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();

  // Verify the candidate actually applied to a job owned by this company
  const { data: appMatch } = await supabase
    .from("applications")
    .select("id, job:jobs!inner(company_id)")
    .eq("student_id", studentId)
    .eq("job.company_id", primaryCompany.company_id)
    .limit(1)
    .maybeSingle();

  if (!appMatch) {
    return NextResponse.json(
      { error: "Can only request documents from candidates who applied to your company." },
      { status: 403 }
    );
  }

  const requestedExpiresAt =
    typeof expiresInDays === "number"
      ? new Date(Date.now() + expiresInDays * 86_400_000).toISOString()
      : null;

  const { data: created, error } = await supabase
    .from("document_sharing_requests")
    .insert({
      student_id: studentId,
      company_id: primaryCompany.company_id,
      requested_by: ctx.userId,
      application_id: applicationId ?? appMatch.id,
      document_id: documentId ?? null,
      requested_category: requestedCategory ?? null,
      purpose,
      status: "pending",
      requested_expires_at: requestedExpiresAt,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const admin = createSupabaseAdminClient();
  const companyName = primaryCompany.company?.name ?? "A company";
  await admin.from("notifications").insert({
    user_id: studentId,
    type: "document_access_request",
    title: `${companyName} requested document access`,
    body: `Purpose: ${purpose}`,
    action_url: "/student/vault",
  });

  await admin.from("audit_logs").insert({
    actor_id: ctx.userId,
    company_id: primaryCompany.company_id,
    action: "document_access_requested",
    resource_type: "document_sharing_request",
    resource_id: created.id,
    details: { student_id: studentId, category: requestedCategory },
  });

  return NextResponse.json({ request: created }, { status: 201 });
}
