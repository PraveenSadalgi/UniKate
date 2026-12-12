import { Suspense } from "react";
import { requirePortalAccess } from "@/lib/auth/session";
import { loadRecommendedJobsForStudent } from "@/lib/data/student-jobs";
import { StudentJobsWorkspace } from "@/components/student/student-jobs-workspace";
import { StudentWorkspaceSkeleton } from "@/components/ui/student-skeletons";

async function StudentJobsContent() {
  const ctx = await requirePortalAccess("student");
  const bundle = await loadRecommendedJobsForStudent(ctx.userId);
  return (
    <StudentJobsWorkspace
      title="Recommended Jobs"
      description="Opportunities matched deterministically to your academic profile, skills, projects, and interests."
      initialJobs={bundle.jobs}
      vaultDocuments={bundle.vaultDocuments}
    />
  );
}

export default function StudentJobsPage() {
  return (
    <Suspense fallback={<StudentWorkspaceSkeleton variant="jobs" />}>
      <StudentJobsContent />
    </Suspense>
  );
}
