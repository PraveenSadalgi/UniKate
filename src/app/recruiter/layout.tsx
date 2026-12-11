import { Suspense, type ReactNode } from "react";
import { PortalShell } from "@/components/layout/portal-shell";
import { requirePortalAccess } from "@/lib/auth/session";
import { RECRUITER_NAV_ITEMS } from "@/lib/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function formatCompanyRole(role?: string): string {
  switch (role) {
    case "company_owner":
      return "Company Owner";
    case "hiring_manager":
      return "Hiring Manager";
    case "interviewer":
      return "Interviewer";
    default:
      return "Recruiter";
  }
}

async function RecruiterLayoutInner({ children }: { children: ReactNode }) {
  const ctx = await requirePortalAccess("recruiter");
  const primaryMembership = ctx.memberships[0];
  const supabase = await createSupabaseServerClient();

  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", ctx.userId)
    .eq("is_read", false);

  return (
    <PortalShell
      portalLabel="Recruiter Portal"
      workspaceTitle={primaryMembership?.company?.name ?? "Company Workspace"}
      userName={ctx.profile.full_name}
      userEmail={ctx.email}
      roleBadge={formatCompanyRole(primaryMembership?.role)}
      verificationBadge={primaryMembership?.company?.verification_status ?? "unverified"}
      unreadNotifications={count ?? 0}
      notificationsHref="/recruiter/notifications"
      navItems={RECRUITER_NAV_ITEMS}
    >
      {children}
    </PortalShell>
  );
}

export default function RecruiterLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-slate-600">
          Loading Recruiter Portal...
        </div>
      }
    >
      <RecruiterLayoutInner>{children}</RecruiterLayoutInner>
    </Suspense>
  );
}
