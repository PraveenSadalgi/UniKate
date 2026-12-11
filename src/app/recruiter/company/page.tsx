import { Suspense } from "react";
import { hasActiveCompanyAccess, requirePortalAccess } from "@/lib/auth/session";
import { loadCompanyProfile } from "@/lib/data/recruiter";
import { CompanyProfileWorkspace } from "@/components/recruiter/company-profile-workspace";
import { Skeleton } from "@/components/ui/form-primitives";

async function RecruiterCompanyContent() {
  const ctx = await requirePortalAccess("recruiter");
  const companyId = ctx.memberships[0]?.company_id ?? "";
  const company = companyId ? await loadCompanyProfile(companyId) : null;

  if (!company) {
    return (
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 text-sm text-slate-600">
        Company workspace not found.
      </div>
    );
  }

  const canEdit = hasActiveCompanyAccess(ctx, company.id, ["company_owner"]);
  return <CompanyProfileWorkspace company={company} canEdit={canEdit} />;
}

export default function RecruiterCompanyPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <RecruiterCompanyContent />
    </Suspense>
  );
}
