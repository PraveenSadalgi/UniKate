import { Suspense } from "react";
import { AccountSettingsCard } from "@/components/layout/account-settings-card";
import { requirePortalAccess } from "@/lib/auth/session";
import {
  SkeletonLoaderShowcase,
  StudentWorkspaceSkeleton,
} from "@/components/ui/student-skeletons";

async function StudentSettingsContent() {
  const ctx = await requirePortalAccess("student");
  return (
    <div className="space-y-6">
      <AccountSettingsCard
        fullName={ctx.profile.full_name}
        email={ctx.email}
        roleLabel="Student"
      />
      <SkeletonLoaderShowcase />
    </div>
  );
}

export default function StudentSettingsPage() {
  return (
    <Suspense fallback={<StudentWorkspaceSkeleton variant="list" />}>
      <StudentSettingsContent />
    </Suspense>
  );
}
