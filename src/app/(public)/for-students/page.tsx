import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const BENEFITS = [
  {
    title: "Visual AI Lessons from Your Notes",
    description:
      "Convert dense academic PDFs or specific syllabus topics into structured, narrated MP4 videos with knowledge-check quizzes.",
  },
  {
    title: "Private Academic Document Vault",
    description:
      "Organize 10th/12th marksheets, semester grades, internship letters, hackathon certificates, and resumes in private storage.",
  },
  {
    title: "Explicit Consent Over Sharing",
    description:
      "Recruiters never browse private documents freely—you approve, set expiration, or revoke every access request.",
  },
  {
    title: "Skill Gap & Learning Recommendations",
    description:
      "See exact matched and missing skills for every job, then launch an AI lesson for any missing skill directly from the job card.",
  },
];

export default function ForStudentsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-2xl space-y-3 rounded-2xl border border-[#DDE9E4] bg-[#F0F7F4] p-6 sm:p-8">
        <Badge>Student Portal</Badge>
        <h1 className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
          Learn faster, protect your credentials, and prepare for real roles
        </h1>
        <p className="text-base text-slate-600">
          Build one Digital Career Passport instead of juggling scattered folders, static notes, and disconnected job boards.
        </p>
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {BENEFITS.map((item) => (
          <Card key={item.title}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#D9F0EA]">
                  <CheckCircle2 className="h-5 w-5 text-[#0F766E]" />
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
          href="/sign-up?role=student"
          className="inline-flex items-center gap-2 rounded-lg bg-[#B45309] px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-800"
        >
          Create Student Account
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
