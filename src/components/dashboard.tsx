"use client";

import { useState, type ElementType } from "react";
import {
  Sparkles,
  GraduationCap,
  LayoutDashboard,
  Compass,
  BookOpen,
  ShieldCheck,
  BriefcaseBusiness,
  Video,
  FileText,
  FolderOpen,
  Settings,
  Bell,
  MessageCircle,
  Menu,
  X,
  ChevronRight,
  ArrowUpRight,
  Plus,
  Search,
  SlidersHorizontal,
  CheckCircle2,
  Clock3,
  Users,
  Building2,
  Eye,
  MoreHorizontal,
  Play,
  Upload,
  LockKeyhole,
  TrendingUp,
  CalendarDays,
  CircleHelp,
  PanelLeftClose,
  Wallet,
  Bookmark,
  ClipboardList,
  UserRound,
  Zap,
  FileCheck2,
} from "lucide-react";

type Portal = "Student" | "Recruiter";
type NavItem = { label: string; icon: ElementType; group?: string };

const studentNav: NavItem[] = [
  { label: "Home", icon: LayoutDashboard, group: "MAIN" },
  { label: "AI Learning Studio", icon: Video },
  { label: "Verified Vault", icon: ShieldCheck },
  { label: "Find opportunities", icon: Compass },
  { label: "Interview room", icon: Users },
  { label: "My courses", icon: BookOpen, group: "WORKSPACE" },
  { label: "Saved", icon: Bookmark },
  { label: "Settings", icon: Settings, group: "PREFERENCES" },
];
const recruiterNav: NavItem[] = [
  { label: "Home", icon: LayoutDashboard, group: "MAIN" },
  { label: "Campus drives", icon: BriefcaseBusiness },
  { label: "Candidates", icon: Users },
  { label: "Interview queue", icon: Video },
  { label: "Review flags", icon: ShieldCheck },
  { label: "Company profile", icon: Building2, group: "WORKSPACE" },
  { label: "Settings", icon: Settings, group: "PREFERENCES" },
];

function Sidebar({
  portal,
  active,
  setActive,
  open,
  close,
}: {
  portal: Portal;
  active: string;
  setActive: (v: string) => void;
  open: boolean;
  close: () => void;
}) {
  const items = portal === "Student" ? studentNav : recruiterNav;
  return (
    <>
      {open && (
        <button
          aria-label="Close navigation"
          onClick={close}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}
      <aside
        className={`sidebar-scroll fixed inset-y-0 left-0 z-50 flex w-[240px] flex-col overflow-y-auto bg-sidebar px-3 py-5 text-white transition-transform duration-200 lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex h-10 items-center justify-between px-2">
          <div className="flex items-center gap-2 text-[21px] font-semibold tracking-[-1px]">
            <span className="text-[25px] text-[#D8D2FA]">✦</span>
            <span>unikate</span>
            <span className="rounded bg-[#242631] px-1.5 py-0.5 text-[9px] font-semibold tracking-[.12em] text-[#C9C4F3]">
              AI
            </span>
          </div>
          <button
            onClick={close}
            className="rounded-md p-1.5 text-gray-400 hover:bg-active lg:hidden"
          >
            <X size={17} />
          </button>
        </div>
        <div className="mt-6 flex items-center gap-3 border-b border-white/10 px-2 pb-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#D9D2FA] to-[#A9C7F0] text-sm font-semibold text-ink">
            JS
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium">Jane Smith</p>
            <p className="mt-0.5 text-[11px] text-gray-400">
              {portal === "Student" ? "MCA · Final year" : "Placement team"}
            </p>
          </div>
          <MoreHorizontal size={17} className="ml-auto text-gray-500" />
        </div>
        <button
          className="mt-4 flex items-center justify-between rounded-lg px-3 py-3 text-left text-[12px] font-medium text-[#D8D2FA] hover:bg-active"
          onClick={() =>
            setActive(
              portal === "Student" ? "Verified Vault" : "Company profile",
            )
          }
        >
          <span className="flex items-center gap-2">
            <Sparkles size={15} />{" "}
            {portal === "Student" ? "My verified profile" : "Company workspace"}
          </span>
          <ArrowUpRight size={14} />
        </button>
        <div className="my-2 border-t border-white/10" />
        {portal === "Recruiter" && (
          <div className="mb-3 mt-2 space-y-1.5">
            <p className="px-3 pb-1 text-[9px] font-semibold tracking-[.15em] text-gray-500">
              QUICK ACTIONS
            </p>
            <button
              onClick={() => {
                setActive("Campus drives");
                close();
              }}
              className="group flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[11px] text-gray-200 transition hover:bg-white/[.07]"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E0DBFA] text-[#51478E]">
                <Plus size={14} />
              </span>
              <span className="flex-1">Create a campus drive</span>
              <ArrowUpRight
                size={13}
                className="text-gray-500 group-hover:text-white"
              />
            </button>
            <button
              onClick={() => {
                setActive("Candidates");
                close();
              }}
              className="group flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[11px] text-gray-200 transition hover:bg-white/[.07]"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#DCE8FC] text-[#315DAB]">
                <Users size={14} />
              </span>
              <span className="flex-1">Review candidates</span>
              <ArrowUpRight
                size={13}
                className="text-gray-500 group-hover:text-white"
              />
            </button>
            <button
              onClick={() => {
                setActive("Interview queue");
                close();
              }}
              className="group flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[11px] text-gray-200 transition hover:bg-white/[.07]"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EDF9A6] text-[#68751C]">
                <Video size={14} />
              </span>
              <span className="flex-1">Manage interviews</span>
              <ArrowUpRight
                size={13}
                className="text-gray-500 group-hover:text-white"
              />
            </button>
          </div>
        )}
        <nav className="flex-1 space-y-1">
          {items.map((item) => (
            <div key={item.label}>
              {item.group && (
                <p className="px-3 pb-2 pt-5 text-[9px] font-semibold tracking-[.15em] text-gray-500">
                  {item.group}
                </p>
              )}
              <button
                onClick={() => {
                  setActive(item.label);
                  close();
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-[10px] text-left text-[12px] transition-colors ${active === item.label ? "bg-[#343744] font-medium text-white" : "text-gray-300 hover:bg-white/[.06] hover:text-white"}`}
              >
                <item.icon size={16} strokeWidth={1.8} />
                <span>{item.label}</span>
                {item.label === "Interview queue" && (
                  <span className="ml-auto rounded-full bg-[#FCE7C2] px-1.5 py-0.5 text-[9px] font-semibold text-[#87510C]">
                    7
                  </span>
                )}
              </button>
            </div>
          ))}
        </nav>
        <div className="mt-5 rounded-xl border border-white/10 bg-white/[.04] p-3">
          <div className="flex items-center gap-2 text-[11px] font-medium">
            <CircleHelp size={14} className="text-[#C9C4F3]" /> Need a hand?
          </div>
          <p className="mt-2 text-[10px] leading-4 text-gray-400">
            Explore the UniKate help centre and get more from your workspace.
          </p>
          <button className="mt-3 text-[10px] font-medium text-white underline decoration-white/30 underline-offset-4">
            Visit help centre
          </button>
        </div>
        <div className="mt-4 flex items-center justify-between px-2 text-[10px] text-gray-500">
          <span>UniKate workspace</span>
          <span>v1.0</span>
        </div>
      </aside>
    </>
  );
}

function Header({
  title,
  onMenu,
  portal,
  setPortal,
}: {
  title: string;
  onMenu: () => void;
  portal: Portal;
  setPortal: (p: Portal) => void;
}) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-white/95 px-5 backdrop-blur md:px-8">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenu}
          className="rounded-lg p-2 text-muted hover:bg-surface lg:hidden"
        >
          <Menu size={19} />
        </button>
        <span className="text-[15px] font-semibold tracking-[-.02em]">
          {title}
        </span>
      </div>
      <div className="flex items-center gap-2 md:gap-3">
        <div className="hidden rounded-full border border-line bg-white p-1 sm:flex">
          {(["Student", "Recruiter"] as Portal[]).map((p) => (
            <button
              key={p}
              onClick={() => setPortal(p)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-medium transition ${portal === p ? "bg-ink text-white" : "text-muted hover:bg-surface"}`}
            >
              {p}
            </button>
          ))}
        </div>
        <button
          aria-label="Messages"
          className="relative rounded-full p-2 text-muted hover:bg-surface"
        >
          <MessageCircle size={17} />
          <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#6E9BE8]" />
        </button>
        <button
          aria-label="Notifications"
          className="relative rounded-full p-2 text-muted hover:bg-surface"
        >
          <Bell size={17} />
          <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#E69A56]" />
        </button>
        <div className="ml-1 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#D9D2FA] to-[#A9C7F0] text-[10px] font-semibold text-ink">
          JS
        </div>
      </div>
    </header>
  );
}

function ActionCard({
  tone,
  title,
  description,
  action,
  icon: Icon,
  onClick,
}: {
  tone: string;
  title: string;
  description: string;
  action: string;
  icon: ElementType;
  onClick: () => void;
}) {
  return (
    <div
      className={`flex min-h-[142px] flex-col justify-between rounded-2xl p-5 ${tone}`}
    >
      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-semibold tracking-[-.02em]">
            {title}
          </h3>
          <Icon size={18} className="opacity-60" />
        </div>
        <p className="mt-1.5 max-w-[260px] text-[12px] leading-5 text-[#414653]">
          {description}
        </p>
      </div>
      <div className="mt-4 flex justify-end">
        <button
          onClick={onClick}
          className="rounded-full bg-[#1C1D24] px-4 py-2 text-[11px] font-medium text-white transition hover:bg-[#383A45]"
        >
          {action}
        </button>
      </div>
    </div>
  );
}

function StudentDashboard({ setActive }: { setActive: (v: string) => void }) {
  const [period, setPeriod] = useState("30d");
  const [showAll, setShowAll] = useState(false);
  const jobs = [
    {
      name: "Software Engineer Trainee",
      company: "Northstar Technologies",
      match: 92,
      tone: "bg-[#D8F2E7] text-[#24785B]",
      tag: "Best match",
    },
    {
      name: "AI Engineer Intern",
      company: "Vertex Labs",
      match: 81,
      tone: "bg-[#DCE8FC] text-[#315DAB]",
      tag: "New",
    },
    {
      name: "QA Associate",
      company: "Brightpath Systems",
      match: 68,
      tone: "bg-[#FCE7C2] text-[#96601B]",
      tag: "Closing soon",
    },
  ];
  return (
    <>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[12px] text-muted">Thursday, December 11, 2026</p>
          <h1 className="mt-1 text-[27px] font-semibold tracking-[-.04em]">
            Welcome back, Jane <span className="text-[24px]">👋</span>
          </h1>
          <p className="mt-1 text-[13px] text-muted">
            Your learning journey is moving forward. Here's your overview.
          </p>
        </div>
        <button
          onClick={() => setActive("Verified Vault")}
          className="hidden items-center gap-2 rounded-full border border-line px-4 py-2 text-[11px] font-medium hover:bg-surface sm:flex"
        >
          <Eye size={14} /> Preview profile
        </button>
      </div>
      <section className="grid gap-3 md:grid-cols-3">
        <ActionCard
          tone="bg-lavender"
          title="Learn something new"
          description="Turn lecture notes and PDFs into narrated explainer videos."
          action="Open Learning Studio"
          icon={Video}
          onClick={() => setActive("AI Learning Studio")}
        />
        <ActionCard
          tone="bg-ice"
          title="Find your next opportunity"
          description="Explore jobs matched to your courses, skills, and credentials."
          action="Browse opportunities"
          icon={Compass}
          onClick={() => setActive("Find opportunities")}
        />
        <ActionCard
          tone="bg-lime"
          title="Keep your credentials ready"
          description="Manage your academic documents and control who can view them."
          action="Open verified vault"
          icon={ShieldCheck}
          onClick={() => setActive("Verified Vault")}
        />
      </section>

      <section className="mt-8 grid gap-3 lg:grid-cols-[1.15fr_1fr_1fr_1fr]">
        <div className="flex flex-col justify-center pr-3">
          <h2 className="text-[18px] font-semibold leading-6 tracking-[-.02em]">
            Your all-in-one workspace
          </h2>
          <p className="mt-2 text-[12px] leading-5 text-muted">
            Keep track of learning, verified credentials, job matches, and
            interviews.
          </p>
        </div>
        <StatusCard
          icon={BookOpen}
          title="Learning"
          detail="2 videos in progress"
          tint="text-[#3C69BD]"
          onClick={() => setActive("AI Learning Studio")}
        />
        <StatusCard
          icon={FileCheck2}
          title="Verified vault"
          detail="2 documents shared"
          tint="text-[#258363]"
          onClick={() => setActive("Verified Vault")}
        />
        <StatusCard
          icon={BriefcaseBusiness}
          title="Applications"
          detail="3 active applications"
          tint="text-[#B87923]"
          onClick={() => setActive("Find opportunities")}
        />
      </section>

      <div className="my-8 border-t border-[#ECEEF1]" />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-semibold tracking-[-.02em]">
            Your activity
          </h2>
          <p className="mt-1 text-[12px] text-muted">
            A snapshot of your UniKate progress.
          </p>
        </div>
        <div className="flex rounded-full border border-line p-1">
          {["7d", "30d", "1y"].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`rounded-full px-3 py-1.5 text-[11px] ${period === p ? "border border-[#C9CDD5] bg-[#F3F4F6] font-semibold text-ink" : "text-muted hover:bg-surface"}`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>
      <section className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <div className="rounded-2xl border border-line p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[12px] text-muted">Learning minutes</p>
              <p className="mt-1 text-[32px] font-semibold leading-10 tracking-[-.04em]">
                {period === "7d" ? "86" : period === "1y" ? "2,480" : "342"}
                <span className="ml-2 text-[11px] font-medium text-[#278466]">
                  ↗ 18%
                </span>
              </p>
            </div>
            <span className="rounded-full bg-[#D8F2E7] px-2.5 py-1 text-[10px] font-medium text-[#24785B]">
              On track
            </span>
          </div>
          <div className="chart-grid relative mt-5 h-[165px] overflow-hidden rounded-lg">
            <svg
              viewBox="0 0 720 160"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full"
            >
              <defs>
                <linearGradient id="fill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#8B80D8" stopOpacity=".22" />
                  <stop offset="100%" stopColor="#8B80D8" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M0 132 C35 130 42 128 72 130 S120 122 145 126 S190 117 220 120 S260 110 288 116 S330 96 360 105 S410 96 438 100 S475 75 510 88 S550 74 580 81 S620 48 646 66 S680 42 720 20 L720 160 L0 160 Z"
                fill="url(#fill)"
              />
              <path
                d="M0 132 C35 130 42 128 72 130 S120 122 145 126 S190 117 220 120 S260 110 288 116 S330 96 360 105 S410 96 438 100 S475 75 510 88 S550 74 580 81 S620 48 646 66 S680 42 720 20"
                fill="none"
                stroke="#8176CE"
                strokeWidth="2.5"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>
          <div className="mt-3 flex justify-between text-[10px] text-faint">
            <span>Dec 1</span>
            <span>Dec 4</span>
            <span>Dec 7</span>
            <span>Dec 10</span>
            <span>Today</span>
          </div>
        </div>
        <div className="rounded-2xl border border-line p-5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold tracking-[.12em] text-[#9A762E]">
              ✦ YOUR PROGRESS
            </span>
            <span className="rounded-full bg-[#F7F8FA] px-2 py-1 text-[10px] text-muted">
              This month
            </span>
          </div>
          <h3 className="mt-4 text-[17px] font-semibold leading-6">
            You're building a stronger profile
          </h3>
          <p className="mt-2 text-[12px] leading-5 text-muted">
            Complete a few more steps to help recruiters understand your skills.
          </p>
          <div className="mt-5 flex items-center justify-between text-[11px]">
            <span className="text-muted">Profile completion</span>
            <strong>75%</strong>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#EEF0F3]">
            <div className="h-full w-3/4 rounded-full bg-[#8277D0]" />
          </div>
          <button
            onClick={() => setActive("Verified Vault")}
            className="mt-5 flex w-full items-center justify-between rounded-full bg-ink px-4 py-2.5 text-[11px] font-medium text-white hover:bg-[#383A45]"
          >
            Complete your profile <ArrowUpRight size={14} />
          </button>
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-[18px] font-semibold tracking-[-.02em]">
              Matched opportunities
            </h2>
            <p className="mt-1 text-[12px] text-muted">
              Based on your courses, certifications, and profile.
            </p>
          </div>
          <button
            onClick={() => setActive("Find opportunities")}
            className="text-[11px] font-medium text-muted hover:text-ink"
          >
            View all <ArrowUpRight size={13} className="ml-1 inline" />
          </button>
        </div>
        <div className="overflow-hidden rounded-2xl border border-line">
          {jobs.slice(0, showAll ? 3 : 2).map((job, i) => (
            <div
              key={job.name}
              className={`flex flex-wrap items-center gap-3 p-4 ${i ? "border-t border-line" : ""}`}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface text-muted">
                <Building2 size={18} />
              </div>
              <div className="min-w-[170px] flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[12px] font-semibold">{job.name}</p>
                  {i === 0 && (
                    <span className="rounded-full bg-[#D8F2E7] px-2 py-0.5 text-[9px] font-medium text-[#24785B]">
                      {job.tag}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-muted">{job.company}</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#EEF0F3]">
                  <div
                    className="h-full rounded-full bg-[#328D70]"
                    style={{ width: `${job.match}%` }}
                  />
                </div>
                <span className="w-8 text-right text-[11px] font-semibold">
                  {job.match}%
                </span>
              </div>
              <button
                onClick={() => setActive("Find opportunities")}
                className="rounded-full border border-line px-3 py-1.5 text-[10px] font-medium hover:bg-surface"
              >
                View role
              </button>
            </div>
          ))}
          <button
            onClick={() => setShowAll(!showAll)}
            className="w-full border-t border-line bg-[#FAFBFC] py-2.5 text-[10px] font-medium text-muted hover:bg-surface"
          >
            {showAll ? "Show less" : "Show all matches"}
          </button>
        </div>
      </section>
    </>
  );
}

function StatusCard({
  icon: Icon,
  title,
  detail,
  tint,
  onClick,
}: {
  icon: ElementType;
  title: string;
  detail: string;
  tint: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="group rounded-xl bg-[#F8F9FB] p-4 text-left transition hover:bg-[#F0F2F5]"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-[12px] font-semibold">{title}</h3>
        <Icon size={15} className={tint} />
      </div>
      <div className="mt-5 flex items-center justify-between">
        <p className="text-[11px] text-muted">{detail}</p>
        <ArrowUpRight
          size={14}
          className="text-faint transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
        />
      </div>
    </button>
  );
}

function RecruiterDashboard({ setActive }: { setActive: (v: string) => void }) {
  const drives = [
    {
      title: "AI Engineer Intern",
      applicants: 74,
      status: "Live",
      tone: "bg-[#D8F2E7] text-[#24785B]",
    },
    {
      title: "Software Engineer Trainee",
      applicants: 112,
      status: "Live",
      tone: "bg-[#D8F2E7] text-[#24785B]",
    },
    {
      title: "QA Associate",
      applicants: 62,
      status: "Draft",
      tone: "bg-[#FCE7C2] text-[#96601B]",
    },
  ];
  return (
    <>
      <div className="mb-7">
        <p className="text-[12px] text-muted">Thursday, December 11, 2026</p>
        <h1 className="mt-1 text-[27px] font-semibold tracking-[-.04em]">
          Good morning, Jane <span>👋</span>
        </h1>
        <p className="mt-1 text-[13px] text-muted">
          Here's what's happening across your campus recruitment.
        </p>
      </div>
      <section
        aria-label="Recruitment overview metrics"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <MetricCard
          label="Open drives"
          value="12"
          change="3 closing this week"
          icon={BriefcaseBusiness}
          tint="text-[#315DAB]"
          surface="bg-[#DCE8FC]"
        />
        <MetricCard
          label="Total applicants"
          value="248"
          change="+18% this month"
          icon={Users}
          tint="text-[#258363]"
          surface="bg-[#D8F2E7]"
        />
        <MetricCard
          label="Shortlisted"
          value="36"
          change="14 awaiting review"
          icon={CheckCircle2}
          tint="text-[#765EB7]"
          surface="bg-[#E5DFFC]"
        />
        <MetricCard
          label="Interviews today"
          value="7"
          change="2 currently in queue"
          icon={CalendarDays}
          tint="text-[#68751C]"
          surface="bg-[#EDF9A6]"
        />
      </section>
      <div className="my-8 border-t border-[#ECEEF1]" />
      <section className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <div className="rounded-2xl border border-line p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[17px] font-semibold">
                Active campus drives
              </h2>
              <p className="mt-1 text-[11px] text-muted">
                Monitor applications and eligibility.
              </p>
            </div>
            <button
              onClick={() => setActive("Campus drives")}
              className="text-[11px] font-medium text-muted"
            >
              View all <ArrowUpRight size={13} className="ml-1 inline" />
            </button>
          </div>
          <div className="mt-4 space-y-2">
            {drives.map((d) => (
              <div
                key={d.title}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-line px-3 py-3"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface">
                  <BriefcaseBusiness size={16} className="text-muted" />
                </div>
                <div className="min-w-[140px] flex-1">
                  <p className="text-[12px] font-semibold">{d.title}</p>
                  <p className="mt-1 text-[10px] text-muted">
                    {d.applicants} eligible applicants
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${d.tone}`}
                >
                  {d.status}
                </span>
                <button
                  onClick={() => setActive("Candidates")}
                  className="rounded-full p-2 text-muted hover:bg-surface"
                >
                  <ArrowUpRight size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-line p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-semibold">Interview queue</h2>
            <span className="rounded-full bg-[#FCE7C2] px-2.5 py-1 text-[10px] font-medium text-[#96601B]">
              Live
            </span>
          </div>
          <p className="mt-1 text-[11px] text-muted">
            MCA Campus Drive · Today
          </p>
          <div className="mt-5 space-y-3">
            <QueueRow
              label="Waiting"
              count="5"
              color="bg-[#DCE8FC] text-[#315DAB]"
            />
            <QueueRow
              label="Up next"
              count="1"
              color="bg-[#FCE7C2] text-[#96601B]"
            />
            <QueueRow
              label="In interview"
              count="1"
              color="bg-[#D8F2E7] text-[#24785B]"
            />
          </div>
          <button
            onClick={() => setActive("Interview queue")}
            className="mt-5 flex w-full items-center justify-between rounded-full bg-ink px-4 py-2.5 text-[11px] font-medium text-white hover:bg-[#383A45]"
          >
            Manage interview queue <ArrowUpRight size={14} />
          </button>
        </div>
      </section>
      <section className="mt-8 rounded-2xl border border-[#EFC3C8] bg-[#FBE5E7] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-white/70 p-2 text-[#B65B66]">
              <ShieldCheck size={18} />
            </div>
            <div>
              <h3 className="text-[14px] font-semibold">
                Proctoring review flags
              </h3>
              <p className="mt-1 text-[11px] text-[#75545A]">
                3 integrity events need human review. Flags never auto-reject a
                candidate.
              </p>
            </div>
          </div>
          <button
            onClick={() => setActive("Review flags")}
            className="rounded-full bg-[#1C1D24] px-4 py-2 text-[11px] font-medium text-white"
          >
            Review flags
          </button>
        </div>
      </section>
    </>
  );
}

function MetricCard({
  label,
  value,
  change,
  icon: Icon,
  tint,
  surface,
}: {
  label: string;
  value: string;
  change: string;
  icon: ElementType;
  tint: string;
  surface: string;
}) {
  return (
    <div className={`rounded-2xl border border-black/[.04] p-4 ${surface}`}>
      <div className="flex items-center justify-between">
        <p className="text-[11px] text-[#51596A]">{label}</p>
        <Icon size={16} className={tint} />
      </div>
      <p className="mt-2 text-[28px] font-semibold tracking-[-.04em] text-[#12131A]">
        {value}
      </p>
      <p className="mt-1 text-[10px] text-[#596274]">{change}</p>
    </div>
  );
}
function QueueRow({
  label,
  count,
  color,
}: {
  label: string;
  count: string;
  color: string;
}) {
  return (
    <div
      className={`flex items-center justify-between rounded-lg px-3 py-2.5 ${color}`}
    >
      <span className="text-[11px] font-medium">{label}</span>
      <span className="text-[12px] font-semibold">{count}</span>
    </div>
  );
}

function FeaturePage({ active, portal }: { active: string; portal: Portal }) {
  const [query, setQuery] = useState("");
  const [uploaded, setUploaded] = useState(false);
  const [consent, setConsent] = useState(true);
  const [playing, setPlaying] = useState(false);
  const isStudent = portal === "Student";
  const titleMap: Record<string, string> = {
    "AI Learning Studio": "AI Learning Studio",
    "Verified Vault": "Verified Vault",
    "Find opportunities": "Find opportunities",
    "Interview room": "Interview room",
    "Campus drives": "Campus drives",
    Candidates: "Candidates",
    "Interview queue": "Interview queue",
    "Review flags": "Review flags",
    "My courses": "My courses",
    Saved: "Saved items",
    Settings: "Settings",
    "Company profile": "Company profile",
  };
  return (
    <div className="max-w-5xl">
      <div className="mb-7">
        <p className="text-[12px] text-muted">
          Workspace / {titleMap[active] || active}
        </p>
        <h1 className="mt-1 text-[26px] font-semibold tracking-[-.04em]">
          {titleMap[active] || active}
        </h1>
        <p className="mt-1 text-[13px] text-muted">
          {active === "AI Learning Studio"
            ? "Transform your study material into visual, narrated learning."
            : active === "Verified Vault"
              ? "Your academic credentials, organized and shared with your consent."
              : active === "Find opportunities"
                ? "Discover roles that align with your skills and coursework."
                : "Manage your UniKate workspace in one place."}
        </p>
      </div>
      {active === "AI Learning Studio" && (
        <div className="grid gap-4 lg:grid-cols-[1.1fr_.9fr]">
          <div className="rounded-2xl border border-line p-5">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-lavender p-2">
                <Video size={17} />
              </div>
              <h2 className="font-semibold">Create a learning video</h2>
            </div>
            <p className="mt-2 text-[12px] text-muted">
              Upload a lecture PDF or enter a topic to get started.
            </p>
            <button
              onClick={() => setUploaded(true)}
              className="mt-5 flex w-full flex-col items-center rounded-xl border border-dashed border-[#C8CBD4] bg-[#FAFBFC] px-4 py-8 text-center hover:bg-surface"
            >
              <Upload size={22} className="text-muted" />
              <span className="mt-2 text-[12px] font-medium">
                {uploaded
                  ? "lecture-notes.pdf selected"
                  : "Choose a PDF to upload"}
              </span>
              <span className="mt-1 text-[10px] text-muted">
                PDF files · Demo interaction
              </span>
            </button>
            <label className="mt-4 block text-[11px] font-medium">
              Or enter a topic
            </label>
            <textarea
              placeholder="e.g. Introduction to neural networks"
              className="mt-2 min-h-24 w-full resize-y rounded-xl border border-line p-3 text-[12px] outline-none focus:border-[#A6A0D9]"
            />
            <button
              onClick={() => setPlaying(true)}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-ink px-4 py-3 text-[11px] font-medium text-white hover:bg-[#383A45]"
            >
              <Sparkles size={14} /> Generate explainer
            </button>
            {playing && (
              <p className="mt-3 rounded-lg bg-[#D8F2E7] p-3 text-[11px] text-[#24785B]">
                Demo: Your explainer request is ready for backend integration.
              </p>
            )}
          </div>
          <div className="rounded-2xl border border-line p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Preview</h2>
              <span className="rounded-full bg-[#F7F8FA] px-2 py-1 text-[10px] text-muted">
                Sample video
              </span>
            </div>
            <div className="mt-4 flex aspect-video items-center justify-center rounded-xl bg-gradient-to-br from-[#DCE8FC] to-[#D8F2E7]">
              <button
                onClick={() => setPlaying(!playing)}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-[#2865C7] text-white shadow-soft"
              >
                <Play size={20} fill="currentColor" />
              </button>
            </div>
            <h3 className="mt-4 text-[13px] font-semibold">
              Understanding Gradient Descent
            </h3>
            <p className="mt-1 text-[11px] text-muted">
              Narrated explainer · 4:12
            </p>
            <div className="mt-5 rounded-xl bg-[#F7F8FA] p-4">
              <p className="text-[11px] font-semibold">Knowledge check</p>
              <p className="mt-2 text-[12px]">
                What does the learning rate control?
              </p>
              {["Step size per update", "Number of layers", "Dataset size"].map(
                (a, i) => (
                  <button
                    key={a}
                    className={`mt-2 w-full rounded-lg border px-3 py-2 text-left text-[11px] ${i === 0 ? "border-[#86C9AE] bg-[#D8F2E7] text-[#24785B]" : "border-line bg-white text-muted"}`}
                  >
                    {String.fromCharCode(65 + i)}. {a}
                  </button>
                ),
              )}
            </div>
          </div>
        </div>
      )}
      {active === "Verified Vault" && (
        <div className="grid gap-4 lg:grid-cols-[1.2fr_.8fr]">
          <div className="rounded-2xl border border-line p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-semibold">Your documents</h2>
                <p className="mt-1 text-[11px] text-muted">
                  Keep your credentials safe and up to date.
                </p>
              </div>
              <button
                onClick={() => setUploaded(true)}
                className="flex items-center gap-2 rounded-full bg-ink px-3 py-2 text-[10px] font-medium text-white"
              >
                <Plus size={13} /> Add document
              </button>
            </div>
            <div className="mt-5 space-y-2">
              {["10th Marksheet", "12th Marksheet", "Degree Certificate"].map(
                (d, i) => (
                  <div
                    key={d}
                    className="flex items-center gap-3 rounded-xl border border-line p-3"
                  >
                    <div className="rounded-lg bg-[#DCE8FC] p-2 text-[#315DAB]">
                      <FileText size={16} />
                    </div>
                    <div className="flex-1">
                      <p className="text-[12px] font-medium">{d}</p>
                      <p className="mt-1 text-[10px] text-muted">
                        {i === 2 ? "Pending verification" : "Verified document"}
                      </p>
                    </div>
                    {i < 2 ? (
                      <span className="flex items-center gap-1 text-[10px] font-medium text-[#258363]">
                        <CheckCircle2 size={13} /> Verified
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[10px] text-[#B87923]">
                        <Clock3 size={13} /> Pending
                      </span>
                    )}
                  </div>
                ),
              )}
            </div>
            {uploaded && (
              <p className="mt-3 rounded-lg bg-[#D8F2E7] p-3 text-[11px] text-[#24785B]">
                Demo: Document selected. Connect Supabase Storage to enable
                uploads.
              </p>
            )}
          </div>
          <div className="rounded-2xl border border-line p-5">
            <div className="flex items-center gap-2">
              <LockKeyhole size={17} className="text-[#258363]" />
              <h2 className="font-semibold">Sharing permissions</h2>
            </div>
            <p className="mt-2 text-[11px] leading-5 text-muted">
              You decide when recruiters can access your documents.
            </p>
            <div className="mt-5 flex items-center justify-between">
              <div>
                <p className="text-[12px] font-medium">Recruiter access</p>
                <p className="mt-1 text-[10px] text-muted">
                  Allow approved recruiters to view
                </p>
              </div>
              <button
                onClick={() => setConsent(!consent)}
                className={`relative h-6 w-11 rounded-full transition ${consent ? "bg-[#258363]" : "bg-[#D5D8DE]"}`}
              >
                <span
                  className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${consent ? "left-6" : "left-1"}`}
                />
              </button>
            </div>
            <div className="mt-5 rounded-xl bg-[#D8F2E7] p-3 text-[11px] leading-5 text-[#24785B]">
              {consent
                ? "Sharing is enabled. You can revoke access at any time."
                : "Sharing is disabled. Recruiters cannot view your vault."}
            </div>
          </div>
        </div>
      )}
      {active === "Find opportunities" && (
        <div className="rounded-2xl border border-line p-5">
          <div className="flex flex-wrap gap-2">
            <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-full border border-line px-3">
              <Search size={15} className="text-muted" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search roles, skills, or companies"
                className="w-full bg-transparent py-2.5 text-[11px] outline-none"
              />
            </div>
            <button className="flex items-center gap-2 rounded-full border border-line px-4 text-[11px]">
              <SlidersHorizontal size={14} /> Filters
            </button>
          </div>
          <div className="mt-5 space-y-3">
            {[
              "Software Engineer Trainee",
              "AI Engineer Intern",
              "QA Associate",
              "Data Analyst Intern",
            ]
              .filter((x) => x.toLowerCase().includes(query.toLowerCase()))
              .map((j, i) => (
                <div
                  key={j}
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-line p-4"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface">
                    <Building2 size={17} className="text-muted" />
                  </div>
                  <div className="min-w-[160px] flex-1">
                    <p className="text-[12px] font-semibold">{j}</p>
                    <p className="mt-1 text-[10px] text-muted">
                      {
                        [
                          "Northstar Technologies",
                          "Vertex Labs",
                          "Brightpath Systems",
                          "Orbit Analytics",
                        ][i]
                      }{" "}
                      · Full time / Internship
                    </p>
                  </div>
                  <span className="rounded-full bg-[#D8F2E7] px-2.5 py-1 text-[10px] font-semibold text-[#24785B]">
                    {[92, 81, 68, 64][i]}% match
                  </span>
                  <button className="rounded-full bg-ink px-4 py-2 text-[10px] font-medium text-white">
                    View role
                  </button>
                </div>
              ))}
          </div>
        </div>
      )}
      {!["AI Learning Studio", "Verified Vault", "Find opportunities"].includes(
        active,
      ) && (
        <div className="rounded-2xl border border-dashed border-[#D6D9E0] bg-[#FAFBFC] px-6 py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-lavender">
            <ClipboardList size={21} />
          </div>
          <h2 className="mt-4 text-[15px] font-semibold">
            {titleMap[active] || active} workspace
          </h2>
          <p className="mx-auto mt-2 max-w-md text-[12px] leading-5 text-muted">
            This section is scaffolded and ready for its workflow. Connect your
            application data and services to make it live.
          </p>
          <button
            onClick={() => setQuery("")}
            className="mt-5 rounded-full border border-line bg-white px-4 py-2 text-[11px] font-medium hover:bg-surface"
          >
            Explore workspace
          </button>
        </div>
      )}
    </div>
  );
}

export default function Dashboard() {
  const [portal, setPortal] = useState<Portal>("Student");
  const [active, setActive] = useState("Home");
  const [menuOpen, setMenuOpen] = useState(false);
  const title = active === "Home" ? "Dashboard" : active;
  const changePortal = (p: Portal) => {
    setPortal(p);
    setActive("Home");
  };
  return (
    <div className="min-h-screen bg-white">
      <Sidebar
        portal={portal}
        active={active}
        setActive={setActive}
        open={menuOpen}
        close={() => setMenuOpen(false)}
      />
      <div className="min-h-screen lg:pl-[240px]">
        <Header
          title={title}
          onMenu={() => setMenuOpen(true)}
          portal={portal}
          setPortal={changePortal}
        />
        <main className="mx-auto max-w-[1440px] px-5 py-7 md:px-8 md:py-8">
          {active === "Home" ? (
            portal === "Student" ? (
              <StudentDashboard setActive={setActive} />
            ) : (
              <RecruiterDashboard setActive={setActive} />
            )
          ) : (
            <FeaturePage active={active} portal={portal} />
          )}
        </main>
        <footer className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 border-t border-[#ECEEF1] px-5 py-5 text-[10px] text-faint md:px-8">
          <span>
            © 2026 UniKate · Learn visually. Verify effortlessly. Hire fairly.
          </span>
          <span className="flex items-center gap-4">
            <a href="#" className="hover:text-ink">
              Privacy
            </a>
            <a href="#" className="hover:text-ink">
              Help centre
            </a>
            <span>Made for campus communities</span>
          </span>
        </footer>
      </div>
    </div>
  );
}
