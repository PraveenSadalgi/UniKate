import Link from "next/link";
import { sanitizeRedirectPath } from "@/lib/auth/validation";
import { Suspense } from "react";
import {
  ArrowRight,
  Award,
  Bell,
  Briefcase,
  Compass,
  FileCheck,
  FolderLock,
  PlayCircle,
  Sparkles,
  User,
  Video,
} from "lucide-react";
import { requirePortalAccess } from "@/lib/auth/session";
import { loadStudentDashboardData } from "@/lib/data/student-dashboard";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, StatCard } from "@/components/ui/dashboard-primitives";
import { StudentDashboardSkeleton } from "@/components/ui/student-skeletons";

async function StudentOverviewContent() {
  const ctx = await requirePortalAccess("student");
  const data = await loadStudentDashboardData(ctx.userId);

  return (
    <div className="space-y-6">
      {/* Vibrant Student Hero Command Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0F172A] via-[#1E3A8A] to-[#4338CA] p-6 text-white shadow-lg sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-emerald-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 left-1/3 h-48 w-48 rounded-full bg-sky-400/20 blur-3xl"
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-200 backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5" />
              Student Learning &amp; Career Hub
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Welcome back, {ctx.profile.full_name || "Student"}
            </h1>
            <p className="text-sm text-blue-100/90">
              Track your academic credentials, AI video lessons, deterministic job matches, and upcoming corporate interviews from one colorful command center.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <Link
                href="/student/learning"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] px-4 py-2.5 text-sm font-semibold text-white shadow-md transition-transform hover:-translate-y-0.5"
              >
                <PlayCircle className="h-4 w-4" />
                Generate AI Lesson
              </Link>
              <Link
                href="/student/jobs"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#0EA5E9] px-4 py-2.5 text-sm font-semibold text-white shadow-md transition-transform hover:-translate-y-0.5"
              >
                <Compass className="h-4 w-4" />
                Explore Matched Jobs
              </Link>
              <Link
                href="/student/vault"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/20"
              >
                <FolderLock className="h-4 w-4 text-emerald-300" />
                Open Vault
              </Link>
            </div>
          </div>

          {/* Embedded Completion Progress Glass Card */}
          <div className="w-full max-w-sm rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-blue-100">Academic &amp; Career Profile</span>
              <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-emerald-200">
                {data.profileCompletion}% complete
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Profile completion"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={data.profileCompletion}
              className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white/15"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-300 to-sky-400 transition-all"
                style={{ width: `${data.profileCompletion}%` }}
              />
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-[11px] text-blue-100/80">
                Higher completion unlocks better job matches
              </span>
              <Link
                href="/student/profile"
                className="inline-flex items-center gap-1 text-xs font-bold text-white hover:text-emerald-200"
              >
                Edit Profile
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Top Color-Coded Pillar Metrics (Real DB Counts) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Vault Documents"
          value={data.documentCount}
          hint="Private encrypted storage"
          icon={FolderLock}
          accent="green"
          href="/student/vault"
        />
        <StatCard
          label="Skills & Achievements"
          value={`${data.skillCount} / ${data.achievementCount}`}
          hint="Skills / achievements logged"
          icon={Award}
          accent="amber"
          href="/student/profile"
        />
        <StatCard
          label="AI Lessons"
          value={data.recentVideos.length}
          hint="Generated educational videos"
          icon={PlayCircle}
          accent="violet"
          href="/student/learning"
        />
        <StatCard
          label="Upcoming Interviews"
          value={data.upcomingInterviews.length}
          hint="Scheduled & waiting queue"
          icon={Video}
          accent="blue"
          href="/student/interviews"
        />
      </div>

      {/* Two-Column Color-Accented Overview Cards */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="overflow-hidden border-amber-200/70">
          <div className="h-1 bg-gradient-to-r from-amber-500 to-orange-500" />
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <Compass className="h-4 w-4" />
              </span>
              <div>
                <CardTitle>Recommended Opportunities</CardTitle>
                <CardDescription>Live roles published by UniKate companies</CardDescription>
              </div>
            </div>
            <Link
              href="/student/jobs"
              className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-100"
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
                    className="flex items-center justify-between rounded-xl border border-amber-100 bg-amber-50/30 px-3.5 py-2.5 transition-colors hover:border-amber-200 hover:bg-amber-50/70"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#0F172A]">{job.title}</p>
                      <p className="text-xs text-slate-500">
                        {job.companyName} · {job.location}
                      </p>
                    </div>
                    <Badge variant="warning">{job.employment_type.replace("_", " ")}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-violet-200/70">
          <div className="h-1 bg-gradient-to-r from-violet-600 to-indigo-600" />
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <PlayCircle className="h-4 w-4" />
              </span>
              <div>
                <CardTitle>Recently Generated AI Videos</CardTitle>
                <CardDescription>Narrated visual lessons &amp; quizzes</CardDescription>
              </div>
            </div>
            <Link
              href="/student/learning"
              className="rounded-lg bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700 hover:bg-violet-100"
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
                    className="flex items-center justify-between rounded-xl border border-violet-100 bg-violet-50/30 px-3.5 py-2.5 transition-colors hover:border-violet-200 hover:bg-violet-50/70"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#0F172A]">{vid.title}</p>
                      <p className="text-xs text-slate-500">{vid.topic}</p>
                    </div>
                    <Badge className="bg-violet-100 text-violet-700">
                      {Math.ceil(vid.duration_seconds / 60)} min
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-emerald-200/70">
          <div className="h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <FileCheck className="h-4 w-4" />
              </span>
              <div>
                <CardTitle>My Applications</CardTitle>
                <CardDescription>Latest recruitment status updates</CardDescription>
              </div>
            </div>
            <Link
              href="/student/applications"
              className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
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
                    className="flex items-center justify-between rounded-xl border border-emerald-100 bg-emerald-50/30 px-3.5 py-2.5"
                  >
                    <span className="text-sm font-medium text-[#0F172A]">
                      {app.jobTitle}
                    </span>
                    <Badge variant="success">{app.status.replace("_", " ")}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-blue-200/70">
          <div className="h-1 bg-gradient-to-r from-sky-500 to-blue-600" />
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
                <Bell className="h-4 w-4" />
              </span>
              <div>
                <CardTitle>Recent Notifications &amp; Quick Actions</CardTitle>
                <CardDescription>Real-time alerts across pillars</CardDescription>
              </div>
            </div>
            <Link
              href="/student/notifications"
              className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#2563EB] hover:bg-blue-100"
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
                      className="block rounded-xl border border-blue-100 bg-blue-50/25 px-3.5 py-2 text-xs transition-colors hover:border-[#2563EB]/40 hover:bg-[#EFF6FF]/60"
                    >
                      <p className="font-semibold text-[#0F172A]">{n.title}</p>
                      <p className="text-slate-600">{n.body}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Link
                href="/student/profile"
                className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/50 px-3 py-2.5 text-xs font-semibold text-indigo-800 transition-colors hover:bg-indigo-100/70"
              >
                <User className="h-3.5 w-3.5 text-indigo-600" />
                Career Passport
              </Link>
              <Link
                href="/student/interviews"
                className="flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50/50 px-3 py-2.5 text-xs font-semibold text-sky-800 transition-colors hover:bg-sky-100/70"
              >
                <Briefcase className="h-3.5 w-3.5 text-sky-600" />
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
    <Suspense fallback={<StudentDashboardSkeleton />}>
      <StudentOverviewContent />
    </Suspense>
  );
}
