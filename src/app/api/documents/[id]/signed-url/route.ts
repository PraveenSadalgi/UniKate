import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { DocumentRow } from "@/types/database";

const SIGNED_URL_EXPIRY_SECONDS = 120;

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await request.json().catch(() => ({}))) as {
    mode?: "preview" | "download";
  };
  const mode = body.mode === "download" ? "download" : "preview";

  const admin = createSupabaseAdminClient();
  const { data: docData } = await admin
    .from("documents")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!docData) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }
  const doc = docData as DocumentRow;

  let authorizedCompanyId: string | null = null;

  if (ctx.profile.role === "student") {
    if (doc.student_id !== ctx.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  } else if (ctx.profile.role === "recruiter") {
    const allowedCompanyIds = ctx.memberships
      .filter((m) => m.is_active && (m.role === "company_owner" || m.role === "hiring_manager"))
      .map((m) => m.company_id);

    if (allowedCompanyIds.length === 0) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const nowIso = new Date().toISOString();
    const { data: perm } = await admin
      .from("document_permissions")
      .select("id, company_id, expires_at")
      .eq("document_id", doc.id)
      .in("company_id", allowedCompanyIds)
      .is("revoked_at", null)
      .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
      .limit(1)
      .maybeSingle();

    if (!perm) {
      return NextResponse.json(
        { error: "Valid student consent permission is required to view this document." },
        { status: 403 }
      );
    }

    authorizedCompanyId = perm.company_id as string;
  } else {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: signedData, error: signErr } = await admin.storage
    .from(doc.storage_bucket)
    .createSignedUrl(doc.storage_path, SIGNED_URL_EXPIRY_SECONDS, {
      download: mode === "download" ? doc.file_name : undefined,
    });

  if (signErr || !signedData?.signedUrl) {
    return NextResponse.json(
      { error: signErr?.message ?? "Failed to create signed URL." },
      { status: 500 }
    );
  }

  await admin.from("document_access_logs").insert({
    document_id: doc.id,
    student_id: doc.student_id,
    accessor_id: ctx.userId,
    company_id: authorizedCompanyId,
    action: mode === "download" ? "download" : "preview",
  });

  return NextResponse.json({
    signedUrl: signedData.signedUrl,
    expiresInSeconds: SIGNED_URL_EXPIRY_SECONDS,
  });
}
