import Link from "next/link";
import { Suspense } from "react";
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Plus,
  Users,
} from "lucide-react";
import { requirePortalAccess } from "@/lib/auth/session";
import { loadRecruiterDashboardData } from "@/lib/data/recruiter-dashboard";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, PageHeader, StatCard } from "@/components/ui/dashboard-primitives";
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

  return (
    <div className="space-y-6">
      <PageHeader
        title={primaryMembership?.company?.name ?? "Company Workspace"}
        description="Real-time recruitment operations, job postings, candidate pipeline, and interview queue overview."
        actions={
          <>
            <Link
              href="/recruiter/jobs"
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Manage Job Postings
            </Link>
            <Link
              href="/recruiter/queue"
              className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-slate-50"
            >
              <Clock className="h-4 w-4" />
              Live Queue
            </Link>
          </>
        }
      />

      {/* Core Recruitment Metrics (Real DB Counts) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active Jobs / Vacancies"
          value={`${data.activeJobsCount} / ${data.totalVacancies}`}
          hint="Published roles & open seats"
          icon={Briefcase}
          href="/recruiter/jobs"
        />
        <StatCard
          label="Total Applications"
          value={data.totalApplications}
          hint={`${data.shortlistedCount} shortlisted`}
          icon={ClipboardList}
          href="/recruiter/applications"
        />
        <StatCard
          label="Interviews"
          value={`${data.upcomingInterviewsCount} / ${data.completedInterviewsCount}`}
          hint="Upcoming / completed"
          icon={Calendar}
          accent="navy"
          href="/recruiter/interviews"
        />
        <StatCard
          label="Selected Candidates"
          value={data.selectedCount}
          hint="Final offers recorded"
          icon={CheckCircle2}
          accent="green"
          href="/recruiter/analytics"
        />
      </div>

      {/* Funnel & Recent Applications */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recruitment Funnel</CardTitle>
            <CardDescription>Live candidate distribution across pipeline stages</CardDescription>
          </CardHeader>
          <CardContent>
            {data.totalApplications === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No applications in funnel yet"
                description="Publish your first job posting or campus recruitment drive to begin receiving student applications."
                actionLabel="Go to Job Postings"
                actionHref="/recruiter/jobs"
              />
            ) : (
              <div className="space-y-3">
                {data.funnel.map((row) => {
                  const pct =
                    data.totalApplications > 0
                      ? Math.round((row.count / data.totalApplications) * 100)
                      : 0;
                  return (
                    <div key={row.stage} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-[#0F172A]">{row.stage}</span>
                        <span className="text-slate-600">{row.count}</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-[#2563EB]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Candidate Activity</CardTitle>
              <CardDescription>Latest student submissions to your jobs</CardDescription>
            </div>
            <Link
              href="/recruiter/applications"
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Open ATS
            </Link>
          </CardHeader>
          <CardContent>
            {data.recentApplications.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No candidate submissions yet"
                description="Once students apply to your published jobs, applications and compatibility breakdowns appear here."
                actionLabel="Schedule Interviews"
                actionHref="/recruiter/interviews"
              />
            ) : (
              <ul className="space-y-2.5">
                {data.recentApplications.map((app) => (
                  <li
                    key={app.id}
                    className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#0F172A]">
                        {app.studentName}
                      </p>
                      <p className="text-xs text-slate-500">{app.jobTitle}</p>
                    </div>
                    <Badge>{app.status.replace("_", " ")}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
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
