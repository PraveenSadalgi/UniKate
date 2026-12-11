import { Suspense } from "react";
import { hasActiveCompanyAccess, requirePortalAccess } from "@/lib/auth/session";
import { loadCompanyJobs } from "@/lib/data/recruiter";
import { JobPostingsWorkspace } from "@/components/recruiter/job-postings-workspace";
import { Skeleton } from "@/components/ui/form-primitives";

async function RecruiterJobsContent() {
  const ctx = await requirePortalAccess("recruiter");
  const companyId = ctx.memberships[0]?.company_id ?? "";
  const canManage = hasActiveCompanyAccess(ctx, companyId, [
    "company_owner",
    "hiring_manager",
  ]);
  const jobs = await loadCompanyJobs(companyId);

  return (
    <JobPostingsWorkspace
      companyId={companyId}
      canManage={canManage}
      jobs={jobs}
    />
  );
}

export default function RecruiterJobsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <RecruiterJobsContent />
    </Suspense>
  );
}
