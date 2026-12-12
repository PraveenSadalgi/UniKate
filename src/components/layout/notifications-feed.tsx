import { createSupabaseServerClient } from "@/lib/supabase/server";
import { NotificationsFeedClient } from "@/components/layout/notifications-feed-client";
import type { NotificationRow } from "@/types/database";

export async function NotificationsFeed({
  userId,
  fallbackHref = "/student",
}: {
  userId: string;
  fallbackHref?: string;
}) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  const items = (data ?? []) as NotificationRow[];

  return (
    <NotificationsFeedClient
      initialItems={items}
      fallbackHref={fallbackHref}
    />
  );
}
