import { Suspense } from "react";
import { requirePortalAccess } from "@/lib/auth/session";
import { loadRecommendedJobsForStudent } from "@/lib/data/student-jobs";
import { StudentJobsWorkspace } from "@/components/student/student-jobs-workspace";
import { StudentWorkspaceSkeleton } from "@/components/ui/student-skeletons";

interface StudentJobsPageProps {
  searchParams: Promise<{ q?: string }>;
}

async function StudentJobsContent({ searchParams }: StudentJobsPageProps) {
  const ctx = await requirePortalAccess("student");
  const [bundle, params] = await Promise.all([
    loadRecommendedJobsForStudent(ctx.userId),
    searchParams,
  ]);
  return (
    <StudentJobsWorkspace
      title="Recommended Jobs"
      description="Opportunities matched deterministically to your academic profile, skills, projects, and interests."
      initialJobs={bundle.jobs}
      vaultDocuments={bundle.vaultDocuments}
      initialSearch={params.q ?? ""}
    />
  );
}

export default function StudentJobsPage({ searchParams }: StudentJobsPageProps) {
  return (
    <Suspense fallback={<StudentWorkspaceSkeleton variant="jobs" />}>
      <StudentJobsContent searchParams={searchParams} />
    </Suspense>
  );
}
