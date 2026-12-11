import { Suspense, type ReactNode } from "react";
import { PortalShell } from "@/components/layout/portal-shell";
import { requirePortalAccess } from "@/lib/auth/session";
import { STUDENT_NAV_ITEMS } from "@/lib/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function StudentLayoutInner({ children }: { children: ReactNode }) {
  const ctx = await requirePortalAccess("student");
  const supabase = await createSupabaseServerClient();

  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", ctx.userId)
    .eq("is_read", false);

  return (
    <PortalShell
      portalLabel="Student Portal"
      workspaceTitle={ctx.profile.full_name || "Student Workspace"}
      userName={ctx.profile.full_name}
      userEmail={ctx.email}
      roleBadge="Student"
      unreadNotifications={count ?? 0}
      notificationsHref="/student/notifications"
      navItems={STUDENT_NAV_ITEMS}
    >
      {children}
    </PortalShell>
  );
}

export default function StudentLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-slate-600">
          Loading Student Portal...
        </div>
      }
    >
      <StudentLayoutInner>{children}</StudentLayoutInner>
    </Suspense>
  );
}
