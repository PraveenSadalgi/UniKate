import { Suspense } from "react";
import { hasActiveCompanyAccess, requirePortalAccess } from "@/lib/auth/session";
import { loadRecruiterInterviewsData } from "@/lib/data/interviews";
import { InterviewScheduleWorkspace } from "@/components/recruiter/interview-schedule-workspace";
import { Skeleton } from "@/components/ui/form-primitives";

async function RecruiterInterviewsContent() {
  const ctx = await requirePortalAccess("recruiter");
  const companyId = ctx.memberships[0]?.company_id ?? "";
  const canManage = hasActiveCompanyAccess(ctx, companyId, [
    "company_owner",
    "hiring_manager",
  ]);
  const bundle = await loadRecruiterInterviewsData(companyId);

  return (
    <InterviewScheduleWorkspace
      initialBundle={bundle}
      canManageSchedule={canManage}
      currentUserId={ctx.userId}
      currentUserName={ctx.profile.full_name || ctx.email}
    />
  );
}

export default function RecruiterInterviewsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <RecruiterInterviewsContent />
    </Suspense>
  );
}
