import { Suspense } from "react";
import { requirePortalAccess } from "@/lib/auth/session";
import { loadStudentInterviewsData } from "@/lib/data/interviews";
import { StudentInterviewsWorkspace } from "@/components/student/student-interviews-workspace";
import { StudentWorkspaceSkeleton } from "@/components/ui/student-skeletons";

async function StudentInterviewsContent() {
  const ctx = await requirePortalAccess("student");
  const interviews = await loadStudentInterviewsData(ctx.userId);

  return (
    <StudentInterviewsWorkspace
      studentId={ctx.userId}
      initialInterviews={interviews}
    />
  );
}

export default function StudentInterviewsPage() {
  return (
    <Suspense fallback={<StudentWorkspaceSkeleton variant="list" />}>
      <StudentInterviewsContent />
    </Suspense>
  );
}
