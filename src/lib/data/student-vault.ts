import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { DocumentRequestStatus, DocumentRow } from "@/types/database";

export interface SharingRequestView {
  id: string;
  company_id: string;
  companyName: string;
  document_id: string | null;
  documentTitle: string | null;
  requested_category: string | null;
  purpose: string;
  status: DocumentRequestStatus;
  requested_expires_at: string | null;
  created_at: string;
}

export interface DocumentPermissionView {
  id: string;
  document_id: string;
  documentTitle: string;
  company_id: string;
  companyName: string;
  granted_at: string;
  expires_at: string | null;
  revoked_at: string | null;
}

export interface DocumentAccessLogView {
  id: string;
  document_id: string;
  documentTitle: string;
  accessorName: string;
  companyName: string | null;
  action: string;
  accessed_at: string;
}

export interface StudentVaultData {
  documents: DocumentRow[];
  requests: SharingRequestView[];
  permissions: DocumentPermissionView[];
  accessLogs: DocumentAccessLogView[];
}

export async function loadStudentVaultData(
  studentId: string
): Promise<StudentVaultData> {
  const supabase = await createSupabaseServerClient();

  const [docsRes, reqRes, permRes, logsRes] = await Promise.all([
    supabase
      .from("documents")
      .select("*")
      .eq("student_id", studentId)
      .order("created_at", { ascending: false }),
    supabase
      .from("document_sharing_requests")
      .select(
        "id, company_id, document_id, requested_category, purpose, status, requested_expires_at, created_at, company:companies(name), doc:documents(title)"
      )
      .eq("student_id", studentId)
      .order("created_at", { ascending: false }),
    supabase
      .from("document_permissions")
      .select(
        "id, document_id, company_id, granted_at, expires_at, revoked_at, company:companies(name), doc:documents(title)"
      )
      .eq("student_id", studentId)
      .order("granted_at", { ascending: false }),
    supabase
      .from("document_access_logs")
      .select(
        "id, document_id, accessor_id, action, accessed_at, doc:documents(title), company:companies(name)"
      )
      .eq("student_id", studentId)
      .order("accessed_at", { ascending: false })
      .limit(30),
  ]);

  const requests: SharingRequestView[] = (reqRes.data ?? []).map((r) => {
    const comp = Array.isArray(r.company) ? r.company[0] : r.company;
    const doc = Array.isArray(r.doc) ? r.doc[0] : r.doc;
    return {
      id: r.id as string,
      company_id: r.company_id as string,
      companyName: (comp as { name?: string } | null)?.name ?? "Company",
      document_id: (r.document_id as string | null) ?? null,
      documentTitle: (doc as { title?: string } | null)?.title ?? null,
      requested_category: (r.requested_category as string | null) ?? null,
      purpose: r.purpose as string,
      status: r.status as DocumentRequestStatus,
      requested_expires_at: (r.requested_expires_at as string | null) ?? null,
      created_at: r.created_at as string,
    };
  });

  const permissions: DocumentPermissionView[] = (permRes.data ?? []).map((p) => {
    const comp = Array.isArray(p.company) ? p.company[0] : p.company;
    const doc = Array.isArray(p.doc) ? p.doc[0] : p.doc;
    return {
      id: p.id as string,
      document_id: p.document_id as string,
      documentTitle: (doc as { title?: string } | null)?.title ?? "Document",
      company_id: p.company_id as string,
      companyName: (comp as { name?: string } | null)?.name ?? "Company",
      granted_at: p.granted_at as string,
      expires_at: (p.expires_at as string | null) ?? null,
      revoked_at: (p.revoked_at as string | null) ?? null,
    };
  });

  const logRows = logsRes.data ?? [];
  const accessorIds = Array.from(
    new Set(logRows.map((l) => l.accessor_id as string).filter(Boolean))
  );
  const accessorProfilesRes =
    accessorIds.length > 0
      ? await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", accessorIds)
      : { data: [] };
  const accessorNameMap = new Map(
    (accessorProfilesRes.data ?? []).map((p) => [
      p.id as string,
      (p.full_name as string) || "User",
    ])
  );

  const accessLogs: DocumentAccessLogView[] = logRows.map((l) => {
    const doc = Array.isArray(l.doc) ? l.doc[0] : l.doc;
    const comp = Array.isArray(l.company) ? l.company[0] : l.company;
    return {
      id: l.id as string,
      document_id: l.document_id as string,
      documentTitle: (doc as { title?: string } | null)?.title ?? "Document",
      accessorName: accessorNameMap.get(l.accessor_id as string) ?? "User",
      companyName: (comp as { name?: string } | null)?.name ?? null,
      action: l.action as string,
      accessed_at: l.accessed_at as string,
    };
  });

  return {
    documents: (docsRes.data ?? []) as DocumentRow[],
    requests,
    permissions,
    accessLogs,
  };
}
