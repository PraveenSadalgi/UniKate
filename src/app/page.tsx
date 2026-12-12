import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Compass,
  FolderLock,
  PlayCircle,
  ShieldCheck,
  Video,
} from "lucide-react";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PublicFooter } from "@/components/layout/public-footer";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const CORE_PILLARS = [
  {
    pillar: "Pillar 1 · Learn",
    title: "AI Educational Video Studio",
    description:
      "Turn dense academic PDFs or topic prompts into structured, narrated MP4 lessons with synchronized slides and knowledge-check quizzes.",
    icon: PlayCircle,
  },
  {
    pillar: "Pillar 2 · Verify",
    title: "Consent-Based Academic Vault",
    description:
      "Store marksheets, certificates, and resumes in private storage. Approve, time-limit, or revoke recruiter document access with full audit logs.",
    icon: FolderLock,
  },
  {
    pillar: "Pillar 3 · Match",
    title: "Explainable Job Discovery",
    description:
      "Deterministic eligibility checks and weighted compatibility scoring reveal matched skills, missing skills, and direct AI learning paths.",
    icon: Compass,
  },
  {
    pillar: "Pillar 4 · Interview",
    title: "Live Queues & Video Rooms",
    description:
      "Real-time waiting queues, native WebRTC 1-on-1 interviews, and responsible consent-based integrity event flagging.",
    icon: Video,
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <PublicNavbar />
      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-[#DDE9E4] bg-[#F0F7F4]">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
            <div className="mx-auto max-w-3xl text-center">
              <Badge className="mb-4">Learn visually. Verify effortlessly. Hire fairly.</Badge>
              <h1 className="text-4xl font-bold tracking-tight text-[#0F172A] sm:text-5xl">
                From Learning to Getting Hired, Unified.
              </h1>
              <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
                UniKate connects AI-powered educational videos, a consent-first academic credential vault, explainable job matching, and structured WebRTC interviews in a single ecosystem.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/sign-up?role=student"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#B45309] px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-amber-800"
                >
                  Get Started as Student
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/sign-up?role=recruiter"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#FFF4E5] px-6 py-3 text-sm font-semibold text-[#7A431F] transition-colors hover:bg-amber-100"
                >
                  <Briefcase className="h-4 w-4" />
                  Create Company Workspace
                </Link>
                <Link
                  href="/how-it-works"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-5 py-3 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-slate-50"
                >
                  How It Works
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Four Pillars */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
              Four Interconnected Pillars
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
              One continuous education-to-employment journey
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {CORE_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} className="flex flex-col border-[#DDE9E4] bg-[#FAFDFC]">
                  <CardHeader>
                    <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-[#E6F4F1] text-[#0F766E]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
                      {item.pillar}
                    </p>
                    <CardTitle>{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Learning-to-Employment Feedback Loop */}
        <section className="border-t border-[#DDE9E4] bg-[#FAFDFC]">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8">
            <div className="space-y-4">
              <Badge variant="success">Learning-to-Employment Loop</Badge>
              <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
                Spot a missing job skill. Learn it visually right inside UniKate.
              </h2>
              <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
                Instead of showing an opaque match percentage, UniKate breaks down compatibility deterministically across skills, education, projects, certifications, and interests—and launches a personalized AI video lesson for any missing skill.
              </p>
              <ul className="space-y-2.5 text-sm text-[#0F172A]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                  Deterministic, reproducible 40 / 25 / 20 / 10 / 5 scoring weights
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                  Consent-based document sharing via short-lived signed URLs
                </li>
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#10B981]" />
                  Responsible interview monitoring: Flag, not reject
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-[#DDE9E4] bg-[#F0F7F4] p-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Connected Workflow
              </p>
              <ol className="mt-4 space-y-3">
                {[
                  "1. Build your academic profile & private Document Vault",
                  "2. Discover eligible roles with transparent skill-gap breakdown",
                  "3. Generate narrated AI educational videos & complete quizzes",
                  "4. Apply, grant consent to documents, & attend live WebRTC interviews",
                ].map((step) => (
                  <li
                    key={step}
                    className="rounded-xl border border-[#DDE9E4] bg-[#FAFDFC] px-4 py-3 text-sm font-medium text-[#0F172A]"
                  >
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
