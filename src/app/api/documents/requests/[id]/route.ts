import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const requestDecisionSchema = z.object({
  decision: z.enum(["approve", "reject", "revoke"]),
  documentId: z.string().uuid().optional(),
  expiresInDays: z.number().int().min(1).max(365).nullable().optional(),
  responseNote: z.string().trim().max(500).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx || ctx.profile.role !== "student") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = requestDecisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid decision payload." },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data: reqRow } = await supabase
    .from("document_sharing_requests")
    .select("*")
    .eq("id", id)
    .eq("student_id", ctx.userId)
    .maybeSingle();

  if (!reqRow) {
    return NextResponse.json({ error: "Request not found." }, { status: 404 });
  }

  const { decision, documentId, expiresInDays, responseNote } = parsed.data;
  const nowIso = new Date().toISOString();
  const admin = createSupabaseAdminClient();

  if (decision === "approve") {
    const resolvedDocId = (reqRow.document_id as string | null) ?? documentId ?? null;
    if (!resolvedDocId) {
      return NextResponse.json(
        { error: "Select a matching document from your vault to grant access." },
        { status: 400 }
      );
    }

    const { data: ownedDoc } = await supabase
      .from("documents")
      .select("id, title")
      .eq("id", resolvedDocId)
      .eq("student_id", ctx.userId)
      .maybeSingle();

    if (!ownedDoc) {
      return NextResponse.json(
        { error: "Selected document does not belong to your vault." },
        { status: 403 }
      );
    }

    const expiresAt =
      typeof expiresInDays === "number"
        ? new Date(Date.now() + expiresInDays * 86_400_000).toISOString()
        : (reqRow.requested_expires_at as string | null) ?? null;

    await supabase
      .from("document_sharing_requests")
      .update({
        status: "approved",
        document_id: resolvedDocId,
        responded_at: nowIso,
        response_note: responseNote || null,
      })
      .eq("id", id)
      .eq("student_id", ctx.userId);

    const { error: permErr } = await supabase.from("document_permissions").insert({
      document_id: resolvedDocId,
      student_id: ctx.userId,
      company_id: reqRow.company_id,
      application_id: reqRow.application_id,
      request_id: reqRow.id,
      granted_by: ctx.userId,
      expires_at: expiresAt,
    });

    if (permErr) {
      return NextResponse.json({ error: permErr.message }, { status: 500 });
    }

    await admin.from("notifications").insert({
      user_id: reqRow.requested_by,
      type: "document_access_decision",
      title: "Document access approved",
      body: `${ctx.profile.full_name || "A candidate"} approved access to "${ownedDoc.title}".`,
      action_url: "/recruiter/candidates",
    });

    await admin.from("audit_logs").insert({
      actor_id: ctx.userId,
      company_id: reqRow.company_id,
      action: "document_access_approved",
      resource_type: "document",
      resource_id: resolvedDocId,
      details: { request_id: id, expires_at: expiresAt },
    });

    return NextResponse.json({ status: "approved" });
  }

  if (decision === "reject") {
    await supabase
      .from("document_sharing_requests")
      .update({
        status: "rejected",
        responded_at: nowIso,
        response_note: responseNote || null,
      })
      .eq("id", id)
      .eq("student_id", ctx.userId);

    await admin.from("notifications").insert({
      user_id: reqRow.requested_by,
      type: "document_access_decision",
      title: "Document access declined",
      body: `${ctx.profile.full_name || "A candidate"} declined the document access request.`,
      action_url: "/recruiter/candidates",
    });

    return NextResponse.json({ status: "rejected" });
  }

  // Revoke active permissions linked to this request
  await supabase
    .from("document_permissions")
    .update({ revoked_at: nowIso, revoked_by: ctx.userId })
    .eq("request_id", id)
    .eq("student_id", ctx.userId)
    .is("revoked_at", null);

  await supabase
    .from("document_sharing_requests")
    .update({ status: "revoked", responded_at: nowIso })
    .eq("id", id)
    .eq("student_id", ctx.userId);

  await admin.from("audit_logs").insert({
    actor_id: ctx.userId,
    company_id: reqRow.company_id,
    action: "document_access_revoked",
    resource_type: "document_sharing_request",
    resource_id: id,
  });

  return NextResponse.json({ status: "revoked" });
}
