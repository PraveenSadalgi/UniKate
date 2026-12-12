import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const COMPANY_BENEFITS = [
  {
    title: "Isolated Multi-Role Workspaces",
    description:
      "Separate permissions for Company Owners, Hiring Managers, and Interviewers enforced via PostgreSQL Row Level Security.",
  },
  {
    title: "Explainable Candidate Alignment",
    description:
      "Inspect deterministic eligibility and weighted skill/education/project alignment rather than unexplainable AI black-box scores.",
  },
  {
    title: "Consent-Gated Credential Review",
    description:
      "Request temporary signed access to marksheets or certificates when reviewing shortlisted candidates, with full audit trails.",
  },
  {
    title: "Live Queues & Responsible Integrity Logs",
    description:
      "Run conflict-free interview schedules, real-time candidate queues, WebRTC rooms, and context-aware Flag-Not-Reject integrity timelines.",
  },
];

export default function ForCompaniesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-2xl space-y-3 rounded-2xl border border-[#DDE9E4] bg-[#F0F7F4] p-6 sm:p-8">
        <Badge>Recruiter &amp; Company Portal</Badge>
        <h1 className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
          Structured campus hiring, queues, and fair interviews in one place
        </h1>
        <p className="text-base text-slate-600">
          Publish eligible roles, track applicants, review consented credentials, and conduct built-in video interviews without external tools.
        </p>
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {COMPANY_BENEFITS.map((item) => (
          <Card key={item.title}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#D9F0EA]">
                  <ShieldCheck className="h-5 w-5 text-[#0F766E]" />
                </span>
                {item.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-slate-600">
              {item.description}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-10">
        <Link
          href="/sign-up?role=recruiter"
          className="inline-flex items-center gap-2 rounded-lg bg-[#B45309] px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-800"
        >
          Create Company Workspace
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
