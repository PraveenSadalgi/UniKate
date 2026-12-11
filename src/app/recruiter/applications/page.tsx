import { Suspense } from "react";
import { hasActiveCompanyAccess, requirePortalAccess } from "@/lib/auth/session";
import { loadRecruiterApplications } from "@/lib/data/recruiter";
import { ApplicationsAtsWorkspace } from "@/components/recruiter/applications-ats-workspace";
import { Skeleton } from "@/components/ui/form-primitives";

async function RecruiterApplicationsContent() {
  const ctx = await requirePortalAccess("recruiter");
  const companyId = ctx.memberships[0]?.company_id ?? "";
  const canManage = hasActiveCompanyAccess(ctx, companyId, [
    "company_owner",
    "hiring_manager",
  ]);
  const applications = await loadRecruiterApplications(companyId);

  return (
    <ApplicationsAtsWorkspace
      companyId={companyId}
      canManage={canManage}
      applications={applications}
    />
  );
}

export default function RecruiterApplicationsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <RecruiterApplicationsContent />
    </Suspense>
  );
}
