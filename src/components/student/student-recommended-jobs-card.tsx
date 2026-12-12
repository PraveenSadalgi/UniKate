"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Bot,
  Briefcase,
  CheckCircle2,
  Compass,
  MapPin,
  Sparkles,
  XCircle,
} from "lucide-react";
import type { RecommendedJobView } from "@/lib/data/student-jobs";
import { MockInterviewModal } from "@/components/student/mock-interview-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/dashboard-primitives";
import { Progress } from "@/components/ui/form-primitives";

export function StudentRecommendedJobsCard({
  initialJobs,
}: {
  initialJobs: RecommendedJobView[];
}) {
  const router = useRouter();
  const [jobs, setJobs] = useState(initialJobs);
  const [mockJob, setMockJob] = useState<RecommendedJobView | null>(null);

  async function handleToggleSave(jobId: string, currentlySaved: boolean) {
    setJobs((prev) =>
      prev.map((j) =>
        j.job.id === jobId ? { ...j, isSaved: !currentlySaved } : j
      )
    );
    const res = await fetch("/api/student/saved-jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId, save: !currentlySaved }),
    });
    if (!res.ok) {
      setJobs((prev) =>
        prev.map((j) =>
          j.job.id === jobId ? { ...j, isSaved: currentlySaved } : j
        )
      );
    } else {
      router.refresh();
    }
  }

  return (
    <>
      <Card className="overflow-hidden border-amber-200/70">
        <div className="h-1 bg-gradient-to-r from-[#2563EB] via-amber-500 to-orange-500" />
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Compass className="h-4 w-4" />
            </span>
            <div>
              <CardTitle>Recommended Opportunities</CardTitle>
              <CardDescription>
                Ranked by deterministic eligibility &amp; compatibility match
              </CardDescription>
            </div>
          </div>
          <Link
            href="/student/jobs"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#EFF6FF] px-3 py-1.5 text-xs font-semibold text-[#2563EB] hover:bg-blue-100"
          >
            View all ({jobs.length})
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>

        <CardContent>
          {jobs.length === 0 ? (
            <EmptyState
              icon={Compass}
              title="No published jobs yet"
              description="Companies have not published open positions yet. Complete your profile and skills while new opportunities arrive."
              actionLabel="Update Skills"
              actionHref="/student/profile"
            />
          ) : (
            <ul className="space-y-3">
              {jobs.slice(0, 4).map((item) => {
                const c = item.compatibility;
                const jobHref = `/student/jobs?q=${encodeURIComponent(item.job.title)}`;

                return (
                  <li
                    key={item.job.id}
                    className="space-y-3 rounded-xl border border-indigo-100 bg-white p-4 transition-all hover:border-blue-300 hover:shadow-xs"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#EFF6FF] text-[#2563EB]">
                          {item.company.logo_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.company.logo_url}
                              alt={item.company.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Briefcase className="h-4 w-4" />
                          )}
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Link
                              href={jobHref}
                              className="truncate text-sm font-bold text-[#0F172A] hover:text-[#2563EB] hover:underline"
                            >
                              {item.job.title}
                            </Link>
                            {c.isEligible ? (
                              <Badge variant="success">
                                <CheckCircle2 className="h-3 w-3" />
                                Eligible
                              </Badge>
                            ) : (
                              <Badge variant="destructive">
                                <XCircle className="h-3 w-3" />
                                Eligibility gap
                              </Badge>
                            )}
                          </div>
                          <p className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-medium text-slate-700">
                              {item.company.name}
                            </span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {item.job.location}
                            </span>
                            <Badge variant="neutral">
                              {item.job.employment_type.replace("_", " ")}
                            </Badge>
                          </p>
                        </div>
                      </div>

                      <div className="w-full sm:w-36 shrink-0 space-y-1">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-slate-500">Match</span>
                          <span className="text-[#2563EB]">{c.totalScore}%</span>
                        </div>
                        <Progress value={c.totalScore} label={`${item.job.title} match`} />
                      </div>
                    </div>

                    {/* Matched & Missing Skills */}
                    {c.matchedSkills.length > 0 || c.missingSkills.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        {c.matchedSkills.slice(0, 3).map((sk) => (
                          <Badge key={sk} variant="success">
                            {sk}
                          </Badge>
                        ))}
                        {c.missingSkills.slice(0, 2).map((sk) => (
                          <Link
                            key={sk}
                            href={`/student/learning?skill=${encodeURIComponent(sk)}&jobId=${item.job.id}`}
                            className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-[#EFF6FF] px-2.5 py-0.5 font-semibold text-[#2563EB] hover:bg-blue-100"
                          >
                            <Sparkles className="h-3 w-3" />
                            Learn {sk}
                          </Link>
                        ))}
                      </div>
                    ) : null}

                    {/* Quick Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleToggleSave(item.job.id, item.isSaved)}
                        >
                          {item.isSaved ? (
                            <>
                              <BookmarkCheck className="h-3.5 w-3.5 text-[#2563EB]" />
                              Saved
                            </>
                          ) : (
                            <>
                              <Bookmark className="h-3.5 w-3.5" />
                              Save
                            </>
                          )}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setMockJob(item)}
                        >
                          <Bot className="h-3.5 w-3.5 text-[#2563EB]" />
                          Mock Interview
                        </Button>
                      </div>

                      {item.existingApplicationStatus ? (
                        <Badge variant="navy">
                          Applied ({item.existingApplicationStatus.replace("_", " ")})
                        </Badge>
                      ) : (
                        <Link
                          href={jobHref}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
                        >
                          View &amp; Apply
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {mockJob ? (
        <MockInterviewModal
          jobId={mockJob.job.id}
          jobTitle={mockJob.job.title}
          companyName={mockJob.company.name}
          onClose={() => setMockJob(null)}
        />
      ) : null}
    </>
  );
}
