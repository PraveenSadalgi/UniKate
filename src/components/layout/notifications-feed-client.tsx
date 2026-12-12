"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Bell, CheckCheck, Trash2 } from "lucide-react";
import { sanitizeRedirectPath } from "@/lib/auth/validation";
import type { NotificationRow } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/dashboard-primitives";

export function NotificationsFeedClient({
  initialItems,
  fallbackHref,
}: {
  initialItems: NotificationRow[];
  fallbackHref: string;
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  const unreadCount = items.filter((item) => !item.is_read).length;

  async function handleOpenNotification(item: NotificationRow) {
    if (!item.is_read) {
      setItems((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n))
      );
      void fetch(`/api/notifications/${item.id}`, { method: "PATCH" }).then(() => {
        router.refresh();
      });
    }

    const target = sanitizeRedirectPath(item.action_url, "");
    if (target) {
      router.push(target);
    } else if (fallbackHref && fallbackHref !== "/student/notifications") {
      router.push(fallbackHref);
    }
  }

  async function handleRemoveNotification(id: string) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/notifications/${id}`, { method: "DELETE" });
      if (res.ok) {
        setItems((prev) => prev.filter((n) => n.id !== id));
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkAllRead() {
    setBulkBusy(true);
    try {
      const res = await fetch("/api/notifications", { method: "PATCH" });
      if (res.ok) {
        setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
        router.refresh();
      }
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleClearAll() {
    setBulkBusy(true);
    try {
      const res = await fetch("/api/notifications", { method: "DELETE" });
      if (res.ok) {
        setItems([]);
        router.refresh();
      }
    } finally {
      setBulkBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Click any alert to open its destination, or remove notifications you no longer need."
        actions={
          items.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              {unreadCount > 0 ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={bulkBusy}
                  onClick={() => void handleMarkAllRead()}
                >
                  <CheckCheck className="mr-1.5 h-4 w-4" />
                  Mark all read
                </Button>
              ) : null}
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={bulkBusy}
                onClick={() => void handleClearAll()}
                className="text-red-600 hover:bg-red-50"
              >
                <Trash2 className="mr-1.5 h-4 w-4" />
                Remove all
              </Button>
            </div>
          ) : null
        }
      />

      {items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="You will see application status updates, document requests, AI video completion alerts, and interview invites here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const hasTarget = Boolean(sanitizeRedirectPath(item.action_url, ""));
            return (
              <Card
                key={item.id}
                className={`transition-colors ${
                  item.is_read ? "bg-white" : "border-[#BFDBFE] bg-[#EFF6FF]/40"
                }`}
              >
                <CardContent className="flex items-start justify-between gap-4 p-4">
                  <button
                    type="button"
                    onClick={() => void handleOpenNotification(item)}
                    className="flex-1 cursor-pointer space-y-1 text-left focus:outline-none"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#0F172A] hover:text-[#2563EB]">
                        {item.title}
                      </p>
                      {!item.is_read ? <Badge>New</Badge> : null}
                      {hasTarget ? (
                        <span className="inline-flex items-center gap-0.5 text-xs font-medium text-[#2563EB]">
                          Open
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </span>
                      ) : null}
                    </div>
                    <p className="text-sm text-slate-600">{item.body}</p>
                    <p className="text-xs text-slate-400">
                      {new Date(item.created_at).toLocaleString()}
                    </p>
                  </button>

                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={`Remove notification ${item.title}`}
                    disabled={busyId === item.id}
                    onClick={() => void handleRemoveNotification(item.id)}
                    className="shrink-0 text-slate-500 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="mr-1 h-4 w-4" />
                    Remove
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
