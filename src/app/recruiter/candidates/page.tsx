import { Suspense } from "react";
import { requirePortalAccess } from "@/lib/auth/session";
import { loadRecruiterApplications } from "@/lib/data/recruiter";
import { CandidatesDirectoryWorkspace } from "@/components/recruiter/candidates-workspace";
import { Skeleton } from "@/components/ui/form-primitives";

async function RecruiterCandidatesContent() {
  const ctx = await requirePortalAccess("recruiter");
  const companyId = ctx.memberships[0]?.company_id ?? "";
  const applications = await loadRecruiterApplications(companyId);

  return <CandidatesDirectoryWorkspace applications={applications} />;
}

export default function RecruiterCandidatesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <RecruiterCandidatesContent />
    </Suspense>
  );
}
