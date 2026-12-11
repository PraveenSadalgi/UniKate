import { Suspense } from "react";
import { AccountSettingsCard } from "@/components/layout/account-settings-card";
import { requirePortalAccess } from "@/lib/auth/session";
import { Skeleton } from "@/components/ui/form-primitives";

async function StudentSettingsContent() {
  const ctx = await requirePortalAccess("student");
  return (
    <AccountSettingsCard
      fullName={ctx.profile.full_name}
      email={ctx.email}
      roleLabel="Student"
    />
  );
}

export default function StudentSettingsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-48 w-full" />}>
      <StudentSettingsContent />
    </Suspense>
  );
}
