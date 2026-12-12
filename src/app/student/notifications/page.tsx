import { Suspense } from "react";
import { NotificationsFeed } from "@/components/layout/notifications-feed";
import { requirePortalAccess } from "@/lib/auth/session";
import { StudentWorkspaceSkeleton } from "@/components/ui/student-skeletons";

async function StudentNotificationsContent() {
  const ctx = await requirePortalAccess("student");
  return <NotificationsFeed userId={ctx.userId} fallbackHref="/student" />;
}

export default function StudentNotificationsPage() {
  return (
    <Suspense fallback={<StudentWorkspaceSkeleton variant="list" />}>
      <StudentNotificationsContent />
    </Suspense>
  );
}
