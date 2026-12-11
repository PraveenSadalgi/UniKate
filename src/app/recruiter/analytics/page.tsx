import { Suspense } from "react";
import { requirePortalAccess } from "@/lib/auth/session";
import { loadRecruiterAnalytics } from "@/lib/data/recruiter";
import { RecruiterAnalyticsWorkspace } from "@/components/recruiter/analytics-workspace";
import { Skeleton } from "@/components/ui/form-primitives";

async function RecruiterAnalyticsContent() {
  const ctx = await requirePortalAccess("recruiter");
  const companyId = ctx.memberships[0]?.company_id ?? "";
  const data = await loadRecruiterAnalytics(companyId);
  return <RecruiterAnalyticsWorkspace data={data} />;
}

export default function RecruiterAnalyticsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <RecruiterAnalyticsContent />
    </Suspense>
  );
}
