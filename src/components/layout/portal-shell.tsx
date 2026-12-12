"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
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
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  PlayCircle,
  Settings,
  ShieldAlert,
  User,
  UserCheck,
  Users,
  Video,
  X,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { UniKateLogo } from "@/components/ui/unikate-logo";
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

const STUDENT_NAV_ICON_ACCENTS: Record<string, string> = {
  "/student": "text-sky-300",
  "/student/profile": "text-indigo-300",
  "/student/vault": "text-emerald-300",
  "/student/learning": "text-violet-300",
  "/student/jobs": "text-amber-300",
  "/student/saved-jobs": "text-orange-300",
  "/student/applications": "text-teal-300",
  "/student/interviews": "text-blue-300",
  "/student/notifications": "text-rose-300",
  "/student/settings": "text-slate-300",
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
  const isStudent = portalLabel === "Student Portal";

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav aria-label={`${portalLabel} navigation`} className="space-y-1 px-3 py-4">
      {navItems.map((item) => {
        const Icon = ICON_MAP[item.icon];
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const isNotif = item.href === notificationsHref;
        const iconAccent = isStudent
          ? active
            ? "text-white"
            : (STUDENT_NAV_ICON_ACCENTS[item.href] ?? "text-blue-300")
          : "";

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150",
              isStudent
                ? active
                  ? "bg-gradient-to-r from-[#2563EB] via-[#4F46E5] to-[#7C3AED] text-white shadow-md shadow-blue-950/30"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
                : active
                  ? "bg-[#EFF6FF] text-[#2563EB]"
                  : "text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]"
            )}
          >
            <span className="flex items-center gap-2.5 truncate">
              <Icon className={cn("h-4 w-4 shrink-0", iconAccent)} />
              <span className="truncate">{item.label}</span>
            </span>
            {isNotif && unreadNotifications > 0 ? (
              <span
                className={cn(
                  "ml-2 rounded-full px-2 py-0.5 text-[11px] font-bold text-white",
                  isStudent
                    ? "bg-gradient-to-r from-rose-500 to-amber-500"
                    : "bg-[#2563EB]"
                )}
              >
                {unreadNotifications}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div
      className={cn(
        "flex min-h-screen",
        isStudent ? "bg-student-canvas" : "bg-[#F8FAFC]"
      )}
    >
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden w-64 shrink-0 flex-col lg:flex print:hidden",
          isStudent
            ? "border-r border-indigo-950/60 bg-gradient-to-b from-[#0F172A] via-[#172554] to-[#1E1B4B] text-white shadow-xl"
            : "border-r border-[#E2E8F0] bg-white"
        )}
      >
        <div
          className={cn(
            "flex h-16 items-center gap-2.5 px-5",
            isStudent ? "border-b border-white/10" : "border-b border-[#E2E8F0]"
          )}
        >
          {isStudent ? (
            <div className="flex min-w-0 flex-col">
              <UniKateLogo size="sm" variant="dark" />
              <span className="mt-0.5 pl-10 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                {portalLabel}
              </span>
            </div>
          ) : (
            <>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-white">
                <GraduationCap className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#0F172A]">UniKate</p>
                <p className="truncate text-[11px] font-medium text-[#2563EB]">
                  {portalLabel}
                </p>
              </div>
            </>
          )}
        </div>

        <div className="flex-1 overflow-y-auto">{renderNavLinks()}</div>

        <div
          className={cn(
            "p-4",
            isStudent ? "border-t border-white/10" : "border-t border-[#E2E8F0]"
          )}
        >
          <div
            className={cn(
              "mb-3 space-y-1",
              isStudent && "rounded-xl border border-white/10 bg-white/5 p-3"
            )}
          >
            <p
              className={cn(
                "truncate text-sm font-semibold",
                isStudent ? "text-white" : "text-[#0F172A]"
              )}
            >
              {userName || userEmail}
            </p>
            <p
              className={cn(
                "truncate text-xs",
                isStudent ? "text-blue-200/80" : "text-slate-500"
              )}
            >
              {userEmail}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <Badge
                variant={isStudent ? "success" : "default"}
                className={isStudent ? "border-emerald-400/30 bg-emerald-500/20 text-emerald-200" : undefined}
              >
                {roleBadge}
              </Badge>
              {verificationBadge ? (
                <Badge variant={verificationBadge === "verified" ? "success" : "neutral"}>
                  {verificationBadge}
                </Badge>
              ) : null}
            </div>
          </div>
          <form action={signOutAction}>
            <button
              type="submit"
              className={cn(
                "flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors",
                isStudent
                  ? "border border-white/15 bg-white/10 text-white hover:bg-white/20"
                  : "border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50"
              )}
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0F172A]/50 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside
            className={cn(
              "relative z-10 flex w-72 max-w-[85vw] flex-col shadow-2xl",
              isStudent
                ? "bg-gradient-to-b from-[#0F172A] via-[#172554] to-[#1E1B4B] text-white"
                : "bg-white"
            )}
          >
            <div
              className={cn(
                "flex h-16 items-center justify-between px-5",
                isStudent ? "border-b border-white/10" : "border-b border-[#E2E8F0]"
              )}
            >
              {isStudent ? (
                <UniKateLogo size="sm" variant="dark" />
              ) : (
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-white">
                    <GraduationCap className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-bold text-[#0F172A]">
                    {portalLabel}
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation"
                className={cn(
                  "rounded-lg p-1.5",
                  isStudent
                    ? "text-slate-300 hover:bg-white/10"
                    : "text-slate-600 hover:bg-slate-100"
                )}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {renderNavLinks(() => setDrawerOpen(false))}
            </div>
            <div
              className={cn(
                "p-4",
                isStudent ? "border-t border-white/10" : "border-t border-[#E2E8F0]"
              )}
            >
              <form action={signOutAction}>
                <button
                  type="submit"
                  className={cn(
                    "flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold",
                    isStudent
                      ? "border border-white/15 bg-white/10 text-white hover:bg-white/20"
                      : "border border-[#E2E8F0] bg-white text-[#0F172A]"
                  )}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </form>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={cn(
            "sticky top-0 z-30 flex h-16 items-center justify-between px-4 sm:px-6 print:hidden",
            isStudent
              ? "border-b border-indigo-100/90 bg-white/85 backdrop-blur-md"
              : "border-b border-[#E2E8F0] bg-white"
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#0F172A] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#0F172A]">
                {workspaceTitle}
              </p>
              <p
                className={cn(
                  "hidden text-xs sm:block",
                  isStudent ? "font-medium text-indigo-600" : "text-slate-500"
                )}
              >
                {portalLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle variant="pill" />
            <Link
              href={notificationsHref}
              aria-label="Notifications"
              className={cn(
                "relative inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors",
                isStudent
                  ? "border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100"
                  : "border-[#E2E8F0] bg-white text-slate-700 hover:bg-slate-50"
              )}
            >
              <Bell className="h-4 w-4" />
              {unreadNotifications > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gradient-to-r from-rose-500 to-amber-500 px-1 text-[10px] font-bold text-white">
                  {unreadNotifications}
                </span>
              ) : null}
            </Link>
            <Link
              href="/"
              className={cn(
                "hidden rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors sm:inline-flex",
                isStudent
                  ? "border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50"
                  : "border-[#E2E8F0] bg-white text-slate-700 hover:bg-slate-50"
              )}
            >
              Public Site
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
