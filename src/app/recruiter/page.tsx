import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileSearch,
  ShieldAlert,
  Users,
} from "lucide-react";
import { requirePortalAccess } from "@/lib/auth/session";
import { loadRecruiterDashboardData } from "@/lib/data/recruiter-dashboard";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/dashboard-primitives";
import { Skeleton } from "@/components/ui/form-primitives";

async function RecruiterOverviewContent() {
  const ctx = await requirePortalAccess("recruiter");
  const primaryMembership = ctx.memberships[0];
  const companyId = primaryMembership?.company_id ?? "";
  const data = companyId
    ? await loadRecruiterDashboardData(companyId)
    : {
        activeJobsCount: 0,
        totalVacancies: 0,
        totalApplications: 0,
        shortlistedCount: 0,
        upcomingInterviewsCount: 0,
        completedInterviewsCount: 0,
        selectedCount: 0,
        funnel: [],
        recentApplications: [],
      };
  const firstName = ctx.profile.full_name?.trim().split(/\s+/)[0] || "there";
  const today = new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());
  const metrics = [
    {
      label: "Open jobs",
      value: data.activeJobsCount,
      hint: `${data.totalVacancies} open seats`,
      icon: Briefcase,
      color: "bg-[#EAF0F6] text-[#2563EB]",
      href: "/recruiter/jobs",
    },
    {
      label: "Total applicants",
      value: data.totalApplications,
      hint: "Across your open roles",
      icon: Users,
      color: "bg-[#D8F2E7] text-[#15803D]",
      valueColor: "soft-stat-up",
      href: "/recruiter/applications",
    },
    {
      label: "Shortlisted",
      value: data.shortlistedCount,
      hint: "Ready for the next step",
      icon: CheckCircle2,
      color: "bg-[#E0DBFA] text-[#47406D]",
      href: "/recruiter/candidates",
    },
    {
      label: "Upcoming interviews",
      value: data.upcomingInterviewsCount,
      hint: `${data.completedInterviewsCount} completed`,
      icon: CalendarDays,
      color: "bg-[#FCE9DC] text-[#C2410C]",
      valueColor: "soft-stat-warn",
      href: "/recruiter/interviews",
    },
  ];

  return (
    <div className="soft-dashboard space-y-7 rounded-2xl border p-4 sm:p-6">
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description={`${primaryMembership?.company?.name ?? "Your company workspace"} · ${today}`}
      />

      <section aria-label="Recruitment overview" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ label, value, hint, icon: Icon, color, valueColor, href }) => (
          <Link
            key={label}
            href={href}
            className="soft-surface soft-action group rounded-xl p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="text-xs font-medium text-[#747986]">{label}</span>
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${color}`}>
                <Icon className="h-[17px] w-[17px]" />
              </span>
            </div>
            <p className={`mt-4 text-[29px] font-semibold leading-none tracking-tight text-[#12131A] ${valueColor ?? ""}`}>
              {value}
            </p>
            <p className="mt-2 flex items-center justify-between text-[11px] text-[#8A909E]">
              {hint}
              <ArrowRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
            </p>
          </Link>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card className="soft-surface">
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>Active campus recruitment</CardTitle>
              <CardDescription className="mt-1">
                Open job postings and available seats.
              </CardDescription>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF0F6] text-[#40536B]">
              <Briefcase className="h-[18px] w-[18px]" />
            </span>
          </CardHeader>
          <CardContent>
            {data.activeJobsCount > 0 ? (
              <>
                <div className="flex items-end gap-2">
                  <span className="text-4xl font-semibold tracking-tight text-[#12131A]">
                    {data.activeJobsCount}
                  </span>
                  <span className="pb-1 text-xs text-[#747986]">
                    {data.activeJobsCount === 1 ? "open role" : "open roles"}
                  </span>
                </div>
                <div className="mt-4 flex items-center justify-between rounded-xl bg-[#F7F8FA] p-3.5">
                  <span className="text-xs text-[#5B616E]">Seats available</span>
                  <span className="text-sm font-semibold text-[#12131A]">{data.totalVacancies}</span>
                </div>
                <Link
                  href="/recruiter/jobs"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#12131A] hover:underline"
                >
                  Manage job postings <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            ) : (
              <EmptyState
                icon={Briefcase}
                title="No open roles yet"
                description="Create a campus drive or job posting to start receiving student applications."
                actionLabel="Create a job posting"
                actionHref="/recruiter/jobs"
              />
            )}
          </CardContent>
        </Card>

        <Card className="soft-surface">
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>Interview queue</CardTitle>
              <CardDescription className="mt-1">
                Current interview workload across your company.
              </CardDescription>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EDF9A6] text-[#59611D]">
              <Clock3 className="h-[18px] w-[18px]" />
            </span>
          </CardHeader>
          <CardContent>
            <div className="soft-well rounded-xl p-4">
              <div className="flex items-end justify-between gap-3">
                <span>
                  <span className="block text-xs text-[#747986]">Scheduled and in progress</span>
                  <span className="mt-1 block text-3xl font-semibold tracking-tight text-[#12131A]">
                    {data.upcomingInterviewsCount}
                  </span>
                </span>
                <Badge className="mb-1 border-0 bg-[#D8F2E7] text-[#315D4A]">
                  {data.completedInterviewsCount} completed
                </Badge>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Link
                href="/recruiter/interviews"
                className="soft-action flex items-center justify-between rounded-xl px-3 py-3 text-xs font-medium text-[#5B616E]"
              >
                Interview schedule <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/recruiter/queue"
                className="soft-action flex items-center justify-between rounded-xl px-3 py-3 text-xs font-medium text-[#5B616E]"
              >
                Live queue <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>

      <div             className="flex gap-3 rounded-2xl border border-[#F0D8DA] bg-[#F8DADD]/60 p-4 sm:p-5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F8DADD] text-[#89565B]">
          <ShieldAlert className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-[#493236]">Integrity flags need human review</h2>
          <p className="mt-1 text-xs leading-5 text-[#735A5E]">
            Proctoring signals are review prompts only. They do not automatically reject candidates.
          </p>
        </div>
        <Link
          href="/recruiter/integrity"
          className="inline-flex shrink-0 items-center gap-1 self-center text-xs font-semibold text-[#634449] hover:underline"
        >
          Review flags <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(300px,0.9fr)]">
        <Card className="soft-surface">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle>Recent candidate activity</CardTitle>
              <CardDescription className="mt-1">
                The latest applications across your roles.
              </CardDescription>
            </div>
            <Link
              href="/recruiter/applications"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#5B616E] hover:text-[#12131A]"
            >
              Open applicants <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {data.recentApplications.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No applications yet"
                description="Applications will appear here after students apply to your open roles."
                actionLabel="Manage job postings"
                actionHref="/recruiter/jobs"
              />
            ) : (
              <ul className="divide-y divide-[#E6E8EC]">
                {data.recentApplications.map((application) => (
                  <li key={application.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#D8F2E7] text-xs font-semibold text-[#315D4A]">
                      {application.studentName.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold text-[#12131A]">
                        {application.studentName}
                      </span>
                      <span className="mt-1 block truncate text-[11px] text-[#747986]">
                        {application.jobTitle}
                      </span>
                    </span>
                    <Badge className="shrink-0 border-0 bg-[#F7F8FA] capitalize text-[#5B616E]">
                      {application.status.replaceAll("_", " ")}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="soft-surface">
          <CardHeader>
            <CardTitle>Candidate pipeline</CardTitle>
            <CardDescription className="mt-1">
              Applications by current recruitment stage.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.totalApplications === 0 ? (
              <EmptyState
                icon={FileSearch}
                title="Your pipeline is ready"
                description="Once students apply, their progress through each hiring stage will be shown here."
              />
            ) : (
              <div className="space-y-4">
                {data.funnel.map((row, index) => {
                  const percentage = Math.round((row.count / data.totalApplications) * 100);
                  const barColors = [
                    "bg-[#B8AAEF]",
                    "bg-[#B8CBE8]",
                    "bg-[#95CBB1]",
                    "bg-[#F1D19A]",
                    "bg-[#A4C77D]",
                  ];
                  return (
                    <div key={row.stage} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#5B616E]">{row.stage}</span>
                        <span className="tabular-nums text-[#747986]">{row.count}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[#F1F2F4]">
                        <div
                          className={`h-full rounded-full ${barColors[index % barColors.length]}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

export default function RecruiterPortalPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-10 w-64" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
        </div>
      }
    >
      <RecruiterOverviewContent />
    </Suspense>
  );
}
