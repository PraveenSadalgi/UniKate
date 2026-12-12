import { Suspense } from "react";
import { requirePortalAccess } from "@/lib/auth/session";
import { loadRecommendedJobsForStudent } from "@/lib/data/student-jobs";
import { StudentJobsWorkspace } from "@/components/student/student-jobs-workspace";
import { StudentWorkspaceSkeleton } from "@/components/ui/student-skeletons";

async function StudentSavedJobsContent() {
  const ctx = await requirePortalAccess("student");
  const bundle = await loadRecommendedJobsForStudent(ctx.userId);
  return (
    <StudentJobsWorkspace
      title="Saved Jobs"
      description="Bookmarked roles with live compatibility breakdowns and missing-skill learning actions."
      initialJobs={bundle.jobs}
      vaultDocuments={bundle.vaultDocuments}
      savedOnly
    />
  );
}

export default function StudentSavedJobsPage() {
  return (
    <Suspense fallback={<StudentWorkspaceSkeleton variant="jobs" />}>
      <StudentSavedJobsContent />
    </Suspense>
  );
}
