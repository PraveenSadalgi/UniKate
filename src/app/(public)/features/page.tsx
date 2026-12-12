import Link from "next/link";
import { ArrowRight, Compass, FolderLock, PlayCircle, ShieldCheck, Users, Video } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const FEATURES = [
  {
    icon: PlayCircle,
    title: "AI Educational Video Studio",
    detail:
      "Upload academic PDFs or enter topic prompts to generate narrated MP4 lessons with synchronized educational slides, thumbnails, subtitles, and knowledge-check MCQs.",
  },
  {
    icon: FolderLock,
    title: "Smart Academic Document Vault",
    detail:
      "Centralize marksheets, resumes, project reports, and certificates in private storage with category filtering, previews, and student-controlled consent sharing.",
  },
  {
    icon: Compass,
    title: "Explainable Job Matching",
    detail:
      "Deterministic weighted compatibility scoring across skills (40%), education (25%), projects/resume (20%), certifications (10%), and career interests (5%).",
  },
  {
    icon: Users,
    title: "Integrated Recruiter ATS & Drives",
    detail:
      "Manage company workspaces, hiring managers, interviewers, campus drives, job postings, candidate pipelines, and structured interview feedback.",
  },
  {
    icon: Video,
    title: "Structured Queues & WebRTC Rooms",
    detail:
      "Real-time candidate waiting rooms with queue positions and browser-based 1-to-1 WebRTC video interviews—no third-party meeting links required.",
  },
  {
    icon: ShieldCheck,
    title: "Responsible Integrity Monitoring",
    detail:
      "Consent-based client-side MediaPipe and visibility checks log timestamped events following the Flag, Not Reject principle—never auto-rejecting candidates.",
  },
];

export default function FeaturesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-2xl space-y-3 rounded-2xl border border-[#DDE9E4] bg-[#F0F7F4] p-6 sm:p-8">
        <Badge>Platform Capabilities</Badge>
        <h1 className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
          Every stage from learning to hiring in one ecosystem
        </h1>
        <p className="text-base text-slate-600">
          UniKate replaces fragmented PDFs, cloud drives, job boards, and external video links with four tightly integrated pillars.
        </p>
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => {
          const Icon = f.icon;
          return (
            <Card key={f.title} className="border-[#DDE9E4] bg-[#FAFDFC]">
              <CardHeader>
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-[#D9F0EA] text-[#0F766E]">
                  <Icon className="h-5 w-5" />
                </div>
                <CardTitle>{f.title}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm leading-relaxed text-slate-600">
                {f.detail}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="mt-12 flex flex-wrap gap-3">
        <Link
          href="/sign-up?role=student"
          className="inline-flex items-center gap-2 rounded-lg bg-[#B45309] px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-800"
        >
          Start Learning &amp; Applying
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          href="/for-companies"
          className="inline-flex items-center gap-2 rounded-lg border border-[#DDE9E4] bg-[#FAFDFC] px-5 py-2.5 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F0F7F4]"
        >
          Explore Recruiter Portal
        </Link>
      </div>
    </div>
  );
}
