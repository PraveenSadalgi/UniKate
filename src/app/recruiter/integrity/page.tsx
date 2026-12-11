import { Suspense } from "react";
import { requirePortalAccess } from "@/lib/auth/session";
import { loadRecruiterIntegrityReports } from "@/lib/data/interview-room";
import { IntegrityReportsWorkspace } from "@/components/recruiter/integrity-reports-workspace";
import { Skeleton } from "@/components/ui/form-primitives";

async function RecruiterIntegrityContent() {
  const ctx = await requirePortalAccess("recruiter");
  const companyId = ctx.memberships[0]?.company_id ?? "";
  const reports = companyId
    ? await loadRecruiterIntegrityReports(companyId)
    : [];

  return <IntegrityReportsWorkspace initialReports={reports} />;
}

export default function RecruiterIntegrityPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <RecruiterIntegrityContent />
    </Suspense>
  );
}
