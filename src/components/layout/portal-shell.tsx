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
            className={cn(
              "flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-[#EFF6FF] text-[#2563EB]"
                : "text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]"
            )}
          >
            <span className="flex items-center gap-2.5 truncate">
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </span>
            {isNotif && unreadNotifications > 0 ? (
              <span className="ml-2 rounded-full bg-[#2563EB] px-2 py-0.5 text-[11px] font-semibold text-white">
                {unreadNotifications}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#E2E8F0] bg-white lg:flex print:hidden">
        <div className="flex h-16 items-center gap-2.5 border-b border-[#E2E8F0] px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-white">
            <GraduationCap className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[#0F172A]">UniKate</p>
            <p className="truncate text-[11px] font-medium text-[#2563EB]">
              {portalLabel}
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">{renderNavLinks()}</div>

        <div className="border-t border-[#E2E8F0] p-4">
          <div className="mb-3 space-y-1">
            <p className="truncate text-sm font-semibold text-[#0F172A]">
              {userName || userEmail}
            </p>
            <p className="truncate text-xs text-slate-500">{userEmail}</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <Badge>{roleBadge}</Badge>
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
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-slate-50"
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
            className="fixed inset-0 bg-[#0F172A]/40"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] px-5">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-white">
                  <GraduationCap className="h-4 w-4" />
                </span>
                <span className="text-sm font-bold text-[#0F172A]">
                  {portalLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation"
                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {renderNavLinks(() => setDrawerOpen(false))}
            </div>
            <div className="border-t border-[#E2E8F0] p-4">
              <form action={signOutAction}>
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A]"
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
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E2E8F0] bg-white px-4 sm:px-6 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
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
              <p className="hidden text-xs text-slate-500 sm:block">
                {portalLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href={notificationsHref}
              aria-label="Notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifications > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2563EB] px-1 text-[10px] font-bold text-white">
                  {unreadNotifications}
                </span>
              ) : null}
            </Link>
            <Link
              href="/"
              className="hidden rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:inline-flex"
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
