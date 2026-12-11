export type NavIconName =
  | "layout-dashboard"
  | "user"
  | "folder-lock"
  | "play-circle"
  | "compass"
  | "bookmark"
  | "file-check"
  | "video"
  | "bell"
  | "settings"
  | "building-2"
  | "users"
  | "briefcase"
  | "user-check"
  | "clipboard-list"
  | "calendar"
  | "clock"
  | "shield-alert"
  | "bar-chart-3";

export interface PortalNavItem {
  href: string;
  label: string;
  icon: NavIconName;
  exact?: boolean;
}

export const STUDENT_NAV_ITEMS: PortalNavItem[] = [
  { href: "/student", label: "Overview", icon: "layout-dashboard", exact: true },
  { href: "/student/profile", label: "My Profile", icon: "user" },
  { href: "/student/vault", label: "Academic Vault", icon: "folder-lock" },
  { href: "/student/learning", label: "AI Learning Studio", icon: "play-circle" },
  { href: "/student/jobs", label: "Recommended Jobs", icon: "compass" },
  { href: "/student/saved-jobs", label: "Saved Jobs", icon: "bookmark" },
  { href: "/student/applications", label: "My Applications", icon: "file-check" },
  { href: "/student/interviews", label: "Interviews", icon: "video" },
  { href: "/student/notifications", label: "Notifications", icon: "bell" },
  { href: "/student/settings", label: "Settings", icon: "settings" },
];

export const RECRUITER_NAV_ITEMS: PortalNavItem[] = [
  { href: "/recruiter", label: "Overview", icon: "layout-dashboard", exact: true },
  { href: "/recruiter/company", label: "Company Profile", icon: "building-2" },
  { href: "/recruiter/team", label: "Team Members", icon: "users" },
  { href: "/recruiter/jobs", label: "Job Postings", icon: "briefcase" },
  { href: "/recruiter/candidates", label: "Candidates", icon: "user-check" },
  { href: "/recruiter/applications", label: "Applications", icon: "clipboard-list" },
  { href: "/recruiter/interviews", label: "Interview Schedule", icon: "calendar" },
  { href: "/recruiter/queue", label: "Live Interview Queue", icon: "clock" },
  { href: "/recruiter/integrity", label: "Integrity Reports", icon: "shield-alert" },
  { href: "/recruiter/analytics", label: "Recruitment Analytics", icon: "bar-chart-3" },
  { href: "/recruiter/notifications", label: "Notifications", icon: "bell" },
  { href: "/recruiter/settings", label: "Settings", icon: "settings" },
];
