import { Suspense } from "react";
import { NotificationsFeed } from "@/components/layout/notifications-feed";
import { requirePortalAccess } from "@/lib/auth/session";
import { Skeleton } from "@/components/ui/form-primitives";

async function StudentNotificationsContent() {
  const ctx = await requirePortalAccess("student");
  return <NotificationsFeed userId={ctx.userId} fallbackHref="/student" />;
}

export default function StudentNotificationsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-48 w-full" />}>
      <StudentNotificationsContent />
    </Suspense>
  );
}
