import { Suspense } from "react";
import { hasActiveCompanyAccess, requirePortalAccess } from "@/lib/auth/session";
import { loadCompanyTeamData } from "@/lib/data/recruiter";
import { TeamManagementWorkspace } from "@/components/recruiter/team-management-workspace";
import { Skeleton } from "@/components/ui/form-primitives";

async function RecruiterTeamContent() {
  const ctx = await requirePortalAccess("recruiter");
  const companyId = ctx.memberships[0]?.company_id ?? "";
  const isOwner = hasActiveCompanyAccess(ctx, companyId, ["company_owner"]);
  const team = await loadCompanyTeamData(companyId);

  return (
    <TeamManagementWorkspace
      companyId={companyId}
      isOwner={isOwner}
      members={team.members}
      invitations={team.invitations}
    />
  );
}

export default function RecruiterTeamPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <RecruiterTeamContent />
    </Suspense>
  );
}
