import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  Bell,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Clock3,
  FileCheck2,
  FolderLock,
  MapPin,
  Sparkles,
  Video,
} from "lucide-react";
import { requirePortalAccess } from "@/lib/auth/session";
import { loadStudentDashboardData } from "@/lib/data/student-dashboard";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/dashboard-primitives";
import { Progress, Skeleton } from "@/components/ui/form-primitives";
import { StudentActivityChart } from "@/components/student/student-activity-chart";

async function StudentOverviewContent() {
  const ctx = await requirePortalAccess("student");
  const data = await loadStudentDashboardData(ctx.userId);
  const firstName = ctx.profile.full_name?.trim().split(/\s+/)[0] || "Student";
  const today = new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());
  const latestApplication = data.recentApplications[0];
  const latestLesson = data.recentVideos[0];

  return (
    <div className="space-y-7">
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description={`Your next opportunity starts here. ${today}.`}
      />

      <section aria-label="Quick actions" className="grid gap-3 md:grid-cols-3">
        <Link
          href="/student/learning"
          className="group flex min-h-36 flex-col justify-between rounded-2xl border border-[#E6E8EC] bg-[#F6FBF9] p-5 transition-colors hover:border-[#CBD5E1] hover:bg-[#E6F4F1]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E6F4F1] text-[#0F766E]">
            <Sparkles className="h-[18px] w-[18px]" />
          </span>
          <span>
            <span className="flex items-center justify-between text-[15px] font-semibold text-[#12131A]">
              Learn something new
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
            <span className="mt-1 block text-xs text-[#5B616E]">
              Turn a topic or class notes into a lesson.
            </span>
          </span>
        </Link>
        <Link
          href="/student/jobs"
          className="group flex min-h-36 flex-col justify-between rounded-2xl border border-[#E6E8EC] bg-[#F6FBF9] p-5 transition-colors hover:border-[#CBD5E1] hover:bg-[#E6F4F1]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E6F4F1] text-[#0F766E]">
            <Briefcase className="h-[18px] w-[18px]" />
          </span>
          <span>
            <span className="flex items-center justify-between text-[15px] font-semibold text-[#12131A]">
              Find your next opportunity
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
            <span className="mt-1 block text-xs text-[#5B616E]">
              Explore open roles from campus employers.
            </span>
          </span>
        </Link>
        <Link
          href="/student/vault"
          className="group flex min-h-36 flex-col justify-between rounded-2xl border border-[#E6E8EC] bg-[#F6FBF9] p-5 transition-colors hover:border-[#CBD5E1] hover:bg-[#E6F4F1]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E6F4F1] text-[#0F766E]">
            <FolderLock className="h-[18px] w-[18px]" />
          </span>
          <span>
            <span className="flex items-center justify-between text-[15px] font-semibold text-[#12131A]">
              Keep credentials ready
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
            <span className="mt-1 block text-xs text-[#5B616E]">
              Securely organize your verified documents.
            </span>
          </span>
        </Link>
      </section>

      <section aria-label="Workspace status" className="grid gap-3 sm:grid-cols-3">
        <Link
          href="/student/learning"
          className="flex min-w-0 items-center gap-3 rounded-xl border border-[#E6E8EC] bg-white p-4 transition-colors hover:bg-[#F7F8FA]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F2EFFD] text-[#61558C]">
            <BookOpen className="h-[18px] w-[18px]" />
          </span>
          <span className="min-w-0">
            <span className="block text-xs text-[#8A909E]">Learning</span>
            <span className="mt-0.5 block truncate text-sm font-semibold text-[#12131A]">
              {latestLesson?.title ?? "Start a new lesson"}
            </span>
          </span>
          <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-[#8A909E]" />
        </Link>
        <Link
          href="/student/vault"
          className="flex items-center gap-3 rounded-xl border border-[#E6E8EC] bg-white p-4 transition-colors hover:bg-[#F7F8FA]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF7F0] text-[#47765F]">
            <FolderLock className="h-[18px] w-[18px]" />
          </span>
          <span>
            <span className="block text-xs text-[#8A909E]">Verified vault</span>
            <span className="mt-0.5 block text-sm font-semibold text-[#12131A]">
              {data.documentCount} {data.documentCount === 1 ? "document" : "documents"}
            </span>
          </span>
          <CheckCircle2 className="ml-auto h-4 w-4 shrink-0 text-[#5A9B79]" />
        </Link>
        <Link
          href="/student/applications"
          className="flex items-center gap-3 rounded-xl border border-[#E6E8EC] bg-white p-4 transition-colors hover:bg-[#F7F8FA]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EDF4F1] text-[#4F716B]">
            <FileCheck2 className="h-[18px] w-[18px]" />
          </span>
          <span>
            <span className="block text-xs text-[#8A909E]">Applications</span>
            <span className="mt-0.5 block text-sm font-semibold capitalize text-[#12131A]">
              {latestApplication?.status.replaceAll("_", " ") ?? "Ready to apply"}
            </span>
          </span>
          <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-[#8A909E]" />
        </Link>
      </section>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.8fr)]">
        <StudentActivityChart lessons={data.recentVideos} asOf={new Date().toISOString()} />

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardTitle>Profile completion</CardTitle>
                <CardDescription className="mt-1">
                  A complete profile helps employers discover you.
                </CardDescription>
              </div>
              <span className="text-xl font-semibold text-[#12131A]">
                {data.profileCompletion}%
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Progress value={data.profileCompletion} label="Profile completion" />
            <div className="rounded-xl border border-[#E6E8EC] bg-[#F7F8FA] p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-[#5B616E]">
                <Video className="h-4 w-4 text-[#73708C]" />
                Upcoming interviews
              </div>
              {data.upcomingInterviews.length > 0 ? (
                <div className="mt-3 space-y-3">
                  {data.upcomingInterviews.slice(0, 2).map((interview) => (
                    <div key={interview.id} className="flex items-center justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold text-[#12131A]">
                          {interview.jobTitle}
                        </span>
                        <span className="mt-1 flex items-center gap-1 text-[10px] capitalize text-[#8A909E]">
                          <Clock3 className="h-3 w-3" />
                          {interview.status.replaceAll("_", " ")}
                        </span>
                      </span>
                      <Link
                        href="/student/interviews"
                        className="shrink-0 text-[11px] font-semibold text-[#5B616E] hover:text-[#12131A]"
                      >
                        View
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-[#8A909E]">
                  Your scheduled interviews will appear here.
                </p>
              )}
            </div>
            <Link
              href="/student/profile"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#12131A] hover:underline"
            >
              Complete your profile <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)]">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle>Opportunities to explore</CardTitle>
              <CardDescription className="mt-1">
                Open roles from companies recruiting through UniKate.
              </CardDescription>
            </div>
            <Link
              href="/student/jobs"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#5B616E] hover:text-[#12131A]"
            >
              Browse all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {data.publishedJobs.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No open roles yet"
                description="New opportunities will show up here. Keep your profile and verified credentials up to date."
                actionLabel="View opportunities"
                actionHref="/student/jobs"
              />
            ) : (
              <ul className="divide-y divide-[#E6E8EC]">
                {data.publishedJobs.map((job) => (
                  <li key={job.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF3F1] text-[#405C57]">
                      <Briefcase className="h-[17px] w-[17px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-[#12131A]">
                        {job.title}
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#747986]">
                        <span>{job.companyName}</span>
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" /> {job.location}
                        </span>
                      </span>
                    </span>
                    <Badge className="shrink-0 border-0 bg-[#F7F8FA] capitalize text-[#5B616E]">
                      {job.employment_type.replaceAll("_", " ")}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle>Recent updates</CardTitle>
              <CardDescription className="mt-1">
                Application and account activity.
              </CardDescription>
            </div>
            <Link
              href="/student/notifications"
              aria-label="View all notifications"
              className="rounded-full p-2 text-[#747986] transition-colors hover:bg-[#F7F8FA] hover:text-[#12131A]"
            >
              <Bell className="h-4 w-4" />
            </Link>
          </CardHeader>
          <CardContent>
            {data.recentNotifications.length > 0 ? (
              <ul className="space-y-3">
                {data.recentNotifications.slice(0, 4).map((notification) => (
                  <li key={notification.id} className="flex gap-3">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#B8AAEF]" />
                    <span>
                      <span className="block text-xs font-semibold text-[#12131A]">
                        {notification.title}
                      </span>
                      <span className="mt-0.5 block text-xs leading-5 text-[#747986]">
                        {notification.body}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs leading-5 text-[#747986]">
                You are all caught up. New account and application updates will appear here.
              </p>
            )}
            {data.recentApplications.length > 0 ? (
              <Link
                href="/student/applications"
                className="mt-5 flex items-center justify-between rounded-xl border border-[#E6E8EC] bg-[#F7F8FA] p-3 text-xs transition-colors hover:bg-[#F1F2F4]"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <FileCheck2 className="h-4 w-4 shrink-0 text-[#64766F]" />
                  <span className="truncate font-medium text-[#12131A]">
                    {data.recentApplications[0].jobTitle}
                  </span>
                </span>
                <Badge className="ml-2 shrink-0 border-0 bg-white capitalize text-[#5B616E]">
                  {data.recentApplications[0].status.replaceAll("_", " ")}
                </Badge>
              </Link>
            ) : (
              <Link
                href="/student/jobs"
                className="mt-5 flex items-center justify-between rounded-xl border border-[#E6E8EC] bg-[#F7F8FA] p-3 text-xs font-medium text-[#5B616E] transition-colors hover:bg-[#F1F2F4]"
              >
                <span className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4" /> Start your first application
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </CardContent>
        </Card>
      </section>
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
