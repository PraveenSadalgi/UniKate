import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const STUDENT_STEPS = [
  "Register and complete your academic onboarding profile",
  "Upload marksheets, certificates, and resumes to your private Academic Vault",
  "Review job recommendations with transparent skill-gap analysis",
  "Generate narrated AI educational videos and complete quizzes for missing skills",
  "Apply, approve document access requests, and join live interview queues",
];

const RECRUITER_STEPS = [
  "Create a company workspace and invite hiring managers and interviewers",
  "Publish job postings with degree, CGPA, and mandatory/preferred skill criteria",
  "Review applicant compatibility breakdowns and request document access",
  "Shortlist candidates and schedule conflict-free interview panels",
  "Conduct WebRTC interviews, review flagged integrity logs, and share feedback",
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-2xl space-y-3 rounded-2xl border border-[#DDE9E4] bg-[#F0F7F4] p-6 sm:p-8">
        <Badge>End-to-End Workflows</Badge>
        <h1 className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
          How UniKate connects students and companies
        </h1>
        <p className="text-base text-slate-600">
          Academic learning, credential sharing, job discovery, and structured interviewing operate on one shared database and authorization model.
        </p>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
              Student Journey
            </p>
            <CardTitle>From concept mastery to placement</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-3">
              {STUDENT_STEPS.map((step, i) => (
                <li
                  key={step}
                  className="flex items-start gap-3 rounded-lg border border-[#DDE9E4] bg-[#FAFDFC] p-3 text-sm text-[#0F172A]"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0F766E] text-xs font-bold text-white">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#10B981]">
              Recruiter Journey
            </p>
            <CardTitle>From drive setup to fair hiring decisions</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-3">
              {RECRUITER_STEPS.map((step, i) => (
                <li
                  key={step}
                  className="flex items-start gap-3 rounded-lg border border-[#DDE9E4] bg-[#FAFDFC] p-3 text-sm text-[#0F172A]"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-xs font-bold text-white">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>

      <div className="mt-10">
        <Link
          href="/sign-up"
          className="inline-flex items-center gap-2 rounded-lg bg-[#B45309] px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-800"
        >
          Get Started Now
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
