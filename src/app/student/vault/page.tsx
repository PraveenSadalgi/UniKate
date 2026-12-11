import { Suspense } from "react";
import { requirePortalAccess } from "@/lib/auth/session";
import { loadStudentVaultData } from "@/lib/data/student-vault";
import { StudentVaultWorkspace } from "@/components/student/student-vault-workspace";
import { Skeleton } from "@/components/ui/form-primitives";

async function StudentVaultContent() {
  const ctx = await requirePortalAccess("student");
  const vaultData = await loadStudentVaultData(ctx.userId);
  return <StudentVaultWorkspace data={vaultData} />;
}

export default function StudentVaultPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <StudentVaultContent />
    </Suspense>
  );
}
