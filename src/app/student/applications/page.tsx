import { Suspense } from "react";
import { requirePortalAccess } from "@/lib/auth/session";
import { loadStudentApplications } from "@/lib/data/student-jobs";
import { StudentApplicationsWorkspace } from "@/components/student/student-applications-workspace";
import { Skeleton } from "@/components/ui/form-primitives";

async function StudentApplicationsContent() {
  const ctx = await requirePortalAccess("student");
  const applications = await loadStudentApplications(ctx.userId);
  return <StudentApplicationsWorkspace applications={applications} />;
}

export default function StudentApplicationsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <StudentApplicationsContent />
    </Suspense>
  );
}
