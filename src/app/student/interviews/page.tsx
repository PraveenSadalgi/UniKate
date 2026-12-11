import { Suspense } from "react";
import { requirePortalAccess } from "@/lib/auth/session";
import { loadStudentInterviewsData } from "@/lib/data/interviews";
import { StudentInterviewsWorkspace } from "@/components/student/student-interviews-workspace";
import { Skeleton } from "@/components/ui/form-primitives";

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
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <StudentInterviewsContent />
    </Suspense>
  );
}
