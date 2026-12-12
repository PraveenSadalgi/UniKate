import { Suspense } from "react";
import { NotificationsFeed } from "@/components/layout/notifications-feed";
import { requirePortalAccess } from "@/lib/auth/session";
import { Skeleton } from "@/components/ui/form-primitives";

async function RecruiterNotificationsContent() {
  const ctx = await requirePortalAccess("recruiter");
  return <NotificationsFeed userId={ctx.userId} fallbackHref="/recruiter" />;
}

export default function RecruiterNotificationsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-48 w-full" />}>
      <RecruiterNotificationsContent />
    </Suspense>
  );
}
