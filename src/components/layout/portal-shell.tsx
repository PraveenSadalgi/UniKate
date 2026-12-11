"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  BarChart3,
  Bell,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  Clock,
  ClipboardList,
  Compass,
  FileCheck,
  FolderLock,
  LayoutDashboard,
  LogOut,
  Menu,
  PlayCircle,
  Plus,
  Settings,
  ShieldAlert,
  Sparkles,
  User,
  UserCheck,
  Users,
  Video,
  X,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { signOutAction } from "@/lib/auth/actions";
import type { NavIconName, PortalNavItem } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const ICON_MAP: Record<NavIconName, LucideIcon> = {
  "layout-dashboard": LayoutDashboard,
  user: User,
  "folder-lock": FolderLock,
  "play-circle": PlayCircle,
  compass: Compass,
  bookmark: Bookmark,
  "file-check": FileCheck,
  video: Video,
  bell: Bell,
  settings: Settings,
  "building-2": Building2,
  users: Users,
  briefcase: Briefcase,
  "user-check": UserCheck,
  "clipboard-list": ClipboardList,
  calendar: Calendar,
  clock: Clock,
  "shield-alert": ShieldAlert,
  "bar-chart-3": BarChart3,
};

interface PortalShellProps {
  portalLabel: "Student Portal" | "Recruiter Portal";
  workspaceTitle: string;
  userName: string;
  userEmail: string;
  roleBadge: string;
  verificationBadge?: string;
  unreadNotifications: number;
  notificationsHref: string;
  navItems: PortalNavItem[];
  children: ReactNode;
}

const recruiterActions = [
  { href: "/recruiter/jobs", label: "Create a campus drive", icon: Plus },
  { href: "/recruiter/candidates", label: "Review candidates", icon: Users },
  { href: "/recruiter/interviews", label: "Manage interviews", icon: Calendar },
];

export function PortalShell({
  portalLabel,
  workspaceTitle,
  userName,
  userEmail,
  roleBadge,
  verificationBadge,
  unreadNotifications,
  notificationsHref,
  navItems,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const isRecruiter = portalLabel === "Recruiter Portal";
  const profileHref = isRecruiter ? "/recruiter/settings" : "/student/profile";
  const initials = userName
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || userEmail.slice(0, 1).toUpperCase();

  useEffect(() => {
    if (!drawerOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [drawerOpen]);

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav aria-label={`${portalLabel} navigation`} className="space-y-1 px-3 py-4">
      {navItems.map((item) => {
        const Icon = ICON_MAP[item.icon];
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const isNotif = item.href === notificationsHref;

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center justify-between rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors",
              active
                ? "bg-[#343744] text-white"
                : "text-[#A7A9B4] hover:bg-[#242630] hover:text-white"
            )}
          >
            <span className="flex items-center gap-3 truncate">
              <Icon className={cn("h-4 w-4 shrink-0", active ? "text-white" : "text-[#858895]")} />
              <span className="truncate">{item.label}</span>
            </span>
            {isNotif && unreadNotifications > 0 ? (
              <span className="ml-2 rounded-full bg-[#EDF9A6] px-2 py-0.5 text-[10px] font-bold text-[#12131A]">
                {unreadNotifications}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  const renderSidebar = (mobile = false) => (
    <aside
      aria-label={`${portalLabel} sidebar`}
      className={cn(
        "flex w-60 shrink-0 flex-col bg-[#12131A] text-white",
        mobile ? "relative z-10 h-full max-w-[85vw] shadow-2xl" : "fixed inset-y-0 left-0 z-30 hidden lg:flex"
      )}
    >
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-5">
        <Link
          href={isRecruiter ? "/recruiter" : "/student"}
          onClick={mobile ? () => setDrawerOpen(false) : undefined}
          className="flex items-center gap-2.5"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EDF9A6] text-[#12131A]">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="text-[17px] font-semibold tracking-tight">UniKate</span>
          <span className="rounded-full border border-white/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[#B8BAC4]">
            AI
          </span>
        </Link>
        {mobile ? (
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation"
            className="rounded-lg p-2 text-[#B8BAC4] hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <div className="mx-4 mt-4 flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#DCE8FC] text-xs font-bold text-[#303B55]">
          {initials}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-xs font-semibold text-white">{userName || "UniKate user"}</span>
          <span className="mt-0.5 block truncate text-[10px] text-[#9A9DA9]">{roleBadge}</span>
        </span>
      </div>

      <div className="mt-5 px-5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#777A86]">
        Workspace
      </div>
      <div className="flex-1 overflow-y-auto">
        {renderNavLinks(mobile ? () => setDrawerOpen(false) : undefined)}
        {isRecruiter ? (
          <section aria-label="Quick actions" className="mx-3 mt-2 border-t border-white/10 pt-4">
            <h2 className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#777A86]">
              Quick actions
            </h2>
            <div className="space-y-1">
              {recruiterActions.map(({ href, label, icon: Icon }, index) => (
                <Link
                  key={href}
                  href={href}
                  onClick={mobile ? () => setDrawerOpen(false) : undefined}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#D1D2D9] transition-colors hover:bg-[#242630] hover:text-white"
                >
                  <span
                    className={cn(
                      "flex h-6 w-6 items-center justify-center rounded-md",
                      index === 0 ? "bg-[#E0DBFA] text-[#47406D]" : index === 1 ? "bg-[#D8F2E7] text-[#315D4A]" : "bg-[#EAF0F6] text-[#40536B]"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  {label}
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </div>

      <div className="border-t border-white/10 p-4">
        {verificationBadge ? (
          <div className="mb-3 flex flex-wrap gap-1.5">
            <Badge
              className={cn(
                "border-0",
                verificationBadge === "verified"
                  ? "bg-[#D8F2E7] text-[#315D4A]"
                  : "bg-white/10 text-[#C6C8D0]"
              )}
            >
              {verificationBadge}
            </Badge>
          </div>
        ) : null}
        <form action={signOutAction}>
          <button
            type="submit"
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#FCA5A5] transition-colors hover:bg-red-500/10 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5 text-[#F87171]" />
            Sign out
          </button>
        </form>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-white text-[#12131A]">
      {renderSidebar()}

      {drawerOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Portal navigation">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 cursor-default bg-[#12131A]/60"
          />
          {renderSidebar(true)}
        </div>
      ) : null}

      <div className="flex min-h-screen min-w-0 flex-col lg:pl-60">
        <header className="flex h-16 items-center justify-between border-b border-[#E6E8EC] bg-[#FAFCFF] px-4 sm:px-7">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E6E8EC] text-[#12131A] transition-colors hover:bg-[#F7F8FA] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>

          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Link
              href={notificationsHref}
              aria-label={`Notifications${unreadNotifications > 0 ? `, ${unreadNotifications} unread` : ""}`}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-[#5B616E] transition-colors hover:bg-[#F7F8FA] hover:text-[#12131A]"
            >
              <Bell className="h-[18px] w-[18px]" />
              {unreadNotifications > 0 ? (
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full border-2 border-white bg-[#E17678]" />
              ) : null}
            </Link>
            <Link
              href={profileHref}
              className="group flex min-w-0 max-w-[220px] items-center gap-3 rounded-xl border border-[#E6E8EC] bg-[#F2F6FC] px-3 py-1.5 transition-colors hover:bg-[#EAF1FA] sm:max-w-[280px]"
            >
              <span className="min-w-0 text-right">
                <span className="block truncate text-sm font-semibold text-[#12131A]">{workspaceTitle}</span>
                <span className="hidden text-[11px] text-[#5B616E] sm:block">{portalLabel}</span>
              </span>
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#DCE8FC] text-[11px] font-bold text-[#303B55] transition-opacity group-hover:opacity-80"
              >
                {initials}
              </span>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-5 sm:px-7 sm:py-7 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
