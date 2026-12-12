import { Suspense } from "react";
import { requirePortalAccess } from "@/lib/auth/session";
import { loadFullStudentProfile } from "@/lib/data/student-profile";
import { AtsResumeSheet } from "@/components/student/ats-resume-sheet";
import { Skeleton } from "@/components/ui/form-primitives";

async function AtsResumeContent() {
  const ctx = await requirePortalAccess("student");
  const fullProfile = await loadFullStudentProfile(ctx.userId);
  if (!fullProfile) {
    return (
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 text-sm text-slate-600">
        Unable to load student profile.
      </div>
    );
  }
  return <AtsResumeSheet data={fullProfile} />;
}

export default function StudentAtsResumePage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <AtsResumeContent />
    </Suspense>
  );
}
