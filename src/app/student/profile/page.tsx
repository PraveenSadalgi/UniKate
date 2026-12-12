import { Suspense } from "react";
import { requirePortalAccess } from "@/lib/auth/session";
import { loadFullStudentProfile } from "@/lib/data/student-profile";
import { StudentProfileWorkspace } from "@/components/student/student-profile-workspace";
import { StudentWorkspaceSkeleton } from "@/components/ui/student-skeletons";

async function StudentProfileContent() {
  const ctx = await requirePortalAccess("student");
  const fullProfile = await loadFullStudentProfile(ctx.userId);
  if (!fullProfile) {
    return (
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 text-sm text-slate-600">
        Unable to load student profile.
      </div>
    );
  }
  return <StudentProfileWorkspace data={fullProfile} />;
}

export default function StudentProfilePage() {
  return (
    <Suspense fallback={<StudentWorkspaceSkeleton variant="profile" />}>
      <StudentProfileContent />
    </Suspense>
  );
}
