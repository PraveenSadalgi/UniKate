import Link from "next/link";
import { sanitizeRedirectPath } from "@/lib/auth/validation";
import { Suspense } from "react";
import {
  Award,
  Bell,
  Briefcase,
  Compass,
  FileCheck,
  FolderLock,
  PlayCircle,
  User,
  Video,
} from "lucide-react";
import { requirePortalAccess } from "@/lib/auth/session";
import { loadStudentDashboardData } from "@/lib/data/student-dashboard";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, PageHeader, StatCard } from "@/components/ui/dashboard-primitives";
import { Progress, Skeleton } from "@/components/ui/form-primitives";

async function StudentOverviewContent() {
  const ctx = await requirePortalAccess("student");
  const data = await loadStudentDashboardData(ctx.userId);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${ctx.profile.full_name || "Student"}`}
        description="Track your academic credentials, AI learning lessons, recommended roles, and upcoming interviews."
        actions={
          <>
            <Link
              href="/student/learning"
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
            >
              <PlayCircle className="h-4 w-4" />
              Generate AI Lesson
            </Link>
            <Link
              href="/student/vault"
              className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-slate-50"
            >
              <FolderLock className="h-4 w-4" />
              Open Vault
            </Link>
          </>
        }
      />

      {/* Profile Completion Banner */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-[#0F172A]">
                Academic &amp; Career Profile Completion
              </span>
              <span className="font-bold text-[#2563EB]">
                {data.profileCompletion}%
              </span>
            </div>
            <Progress value={data.profileCompletion} label="Profile completion" />
          </div>
          <Link
            href="/student/profile"
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#EFF6FF] px-4 py-2 text-xs font-semibold text-[#2563EB] hover:bg-blue-100"
          >
            Complete Profile
          </Link>
        </CardContent>
      </Card>

      {/* Top Metrics (Real DB Counts) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Vault Documents"
          value={data.documentCount}
          hint="Private encrypted storage"
          icon={FolderLock}
          href="/student/vault"
        />
        <StatCard
          label="Skills & Achievements"
          value={`${data.skillCount} / ${data.achievementCount}`}
          hint="Skills / achievements logged"
          icon={Award}
          accent="green"
          href="/student/profile"
        />
        <StatCard
          label="AI Lessons"
          value={data.recentVideos.length}
          hint="Generated educational videos"
          icon={PlayCircle}
          href="/student/learning"
        />
        <StatCard
          label="Upcoming Interviews"
          value={data.upcomingInterviews.length}
          hint="Scheduled & waiting queue"
          icon={Video}
          accent="navy"
          href="/student/interviews"
        />
      </div>

      {/* Two-Column Overview */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recommended Opportunities</CardTitle>
              <CardDescription>Live roles published by UniKate companies</CardDescription>
            </div>
            <Link
              href="/student/jobs"
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {data.publishedJobs.length === 0 ? (
              <EmptyState
                icon={Compass}
                title="No published jobs yet"
                description="Companies have not published open positions yet. Complete your profile and skills while new opportunities arrive."
                actionLabel="Update Skills"
                actionHref="/student/profile"
              />
            ) : (
              <ul className="space-y-2.5">
                {data.publishedJobs.map((job) => (
                  <li
                    key={job.id}
                    className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#0F172A]">{job.title}</p>
                      <p className="text-xs text-slate-500">
                        {job.companyName} · {job.location}
                      </p>
                    </div>
                    <Badge>{job.employment_type.replace("_", " ")}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recently Generated AI Videos</CardTitle>
              <CardDescription>Narrated visual lessons &amp; quizzes</CardDescription>
            </div>
            <Link
              href="/student/learning"
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Open Studio
            </Link>
          </CardHeader>
          <CardContent>
            {data.recentVideos.length === 0 ? (
              <EmptyState
                icon={PlayCircle}
                title="No AI educational videos yet"
                description="Upload an academic PDF or enter a topic prompt to generate a structured narrated video and quiz."
                actionLabel="Launch AI Learning Studio"
                actionHref="/student/learning"
              />
            ) : (
              <ul className="space-y-2.5">
                {data.recentVideos.map((vid) => (
                  <li
                    key={vid.id}
                    className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#0F172A]">{vid.title}</p>
                      <p className="text-xs text-slate-500">{vid.topic}</p>
                    </div>
                    <Badge variant="neutral">
                      {Math.ceil(vid.duration_seconds / 60)} min
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>My Applications</CardTitle>
              <CardDescription>Latest recruitment status updates</CardDescription>
            </div>
            <Link
              href="/student/applications"
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Track all
            </Link>
          </CardHeader>
          <CardContent>
            {data.recentApplications.length === 0 ? (
              <EmptyState
                icon={FileCheck}
                title="No applications submitted yet"
                description="Browse recommended jobs to inspect eligibility and submit your first application."
                actionLabel="Browse Jobs"
                actionHref="/student/jobs"
              />
            ) : (
              <ul className="space-y-2.5">
                {data.recentApplications.map((app) => (
                  <li
                    key={app.id}
                    className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3.5 py-2.5"
                  >
                    <span className="text-sm font-medium text-[#0F172A]">
                      {app.jobTitle}
                    </span>
                    <Badge>{app.status.replace("_", " ")}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Notifications &amp; Quick Actions</CardTitle>
              <CardDescription>Real-time alerts across pillars</CardDescription>
            </div>
            <Link
              href="/student/notifications"
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              All alerts
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.recentNotifications.length === 0 ? (
              <EmptyState
                icon={Bell}
                title="You are all caught up"
                description="Application updates, document sharing requests, video completions, and interview alerts will appear here."
              />
            ) : (
              <ul className="space-y-2">
                {data.recentNotifications.map((n) => (
                  <li key={n.id}>
                    <Link
                      href={sanitizeRedirectPath(n.action_url, "/student/notifications")}
                      className="block rounded-lg border border-[#E2E8F0] px-3.5 py-2 text-xs transition-colors hover:border-[#2563EB]/40 hover:bg-[#EFF6FF]/40"
                    >
                      <p className="font-semibold text-[#0F172A]">{n.title}</p>
                      <p className="text-slate-600">{n.body}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <Link
                href="/student/profile"
                className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
              >
                <User className="h-3.5 w-3.5 text-[#2563EB]" />
                Career Passport
              </Link>
              <Link
                href="/student/interviews"
                className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
              >
                <Briefcase className="h-3.5 w-3.5 text-[#2563EB]" />
                Waiting Room
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function StudentPortalPage() {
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
      <StudentOverviewContent />
    </Suspense>
  );
}
