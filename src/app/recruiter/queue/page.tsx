import { Suspense } from "react";
import { requirePortalAccess } from "@/lib/auth/session";
import { loadRecruiterInterviewsData } from "@/lib/data/interviews";
import { LiveQueueWorkspace } from "@/components/recruiter/live-queue-workspace";
import { Skeleton } from "@/components/ui/form-primitives";

async function RecruiterQueueContent() {
  const ctx = await requirePortalAccess("recruiter");
  const companyId = ctx.memberships[0]?.company_id ?? "";
  const bundle = await loadRecruiterInterviewsData(companyId);

  return (
    <LiveQueueWorkspace
      companyId={companyId}
      initialSessions={bundle.sessions}
    />
  );
}

export default function RecruiterQueuePage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <RecruiterQueueContent />
    </Suspense>
  );
}
