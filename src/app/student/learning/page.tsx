import { Suspense } from "react";
import { requirePortalAccess } from "@/lib/auth/session";
import { loadStudentLearningData } from "@/lib/data/student-learning";
import { AiLearningStudio } from "@/components/student/ai-learning-studio";
import { StudentWorkspaceSkeleton } from "@/components/ui/student-skeletons";

interface StudentLearningPageProps {
  searchParams: Promise<{ skill?: string; jobId?: string }>;
}

async function StudentLearningContent({
  searchParams,
}: StudentLearningPageProps) {
  const ctx = await requirePortalAccess("student");
  const [bundle, params] = await Promise.all([
    loadStudentLearningData(ctx.userId),
    searchParams,
  ]);

  return (
    <AiLearningStudio
      studentId={ctx.userId}
      initialBundle={bundle}
      initialSkill={params.skill}
      initialJobId={params.jobId}
    />
  );
}

export default function StudentLearningPage({
  searchParams,
}: StudentLearningPageProps) {
  return (
    <Suspense fallback={<StudentWorkspaceSkeleton variant="learning" />}>
      <StudentLearningContent searchParams={searchParams} />
    </Suspense>
  );
}
