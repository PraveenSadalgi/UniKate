import { Suspense } from "react";
import { AccountSettingsCard } from "@/components/layout/account-settings-card";
import { requirePortalAccess } from "@/lib/auth/session";
import { Skeleton } from "@/components/ui/form-primitives";

async function RecruiterSettingsContent() {
  const ctx = await requirePortalAccess("recruiter");
  const primary = ctx.memberships[0];
  return (
    <AccountSettingsCard
      fullName={ctx.profile.full_name}
      email={ctx.email}
      roleLabel={primary?.role ?? "recruiter"}
      workspaceName={primary?.company?.name}
    />
  );
}

export default function RecruiterSettingsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-48 w-full" />}>
      <RecruiterSettingsContent />
    </Suspense>
  );
}
