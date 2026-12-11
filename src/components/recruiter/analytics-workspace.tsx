"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, Briefcase, CheckCircle2, Percent, Users } from "lucide-react";
import type { RecruiterAnalyticsData } from "@/lib/data/recruiter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState, PageHeader, StatCard } from "@/components/ui/dashboard-primitives";

export function RecruiterAnalyticsWorkspace({
  data,
}: {
  data: RecruiterAnalyticsData;
}) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Recruitment Analytics"
        description="Live database-driven hiring metrics, conversion rates, and applicant distributions."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Applicants"
          value={data.totalApplicants}
          hint={`${data.activeJobs} active jobs (${data.activeDrivesCount} campus drives)`}
          icon={Users}
        />
        <StatCard
          label="Shortlisting Rate"
          value={`${data.shortlistedRatePercent}%`}
          hint="Shortlisted or beyond"
          icon={Percent}
        />
        <StatCard
          label="Interview Completion"
          value={`${data.interviewCompletionRatePercent}%`}
          hint="Completed vs. scheduled"
          icon={Briefcase}
          accent="navy"
        />
        <StatCard
          label="Selection Rate"
          value={`${data.selectionRatePercent}%`}
          hint="Selected vs. total applicants"
          icon={CheckCircle2}
          accent="green"
        />
      </div>

      {data.totalJobs === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No recruitment analytics data yet"
          description="Publish job postings and receive student applications to populate live charts."
          actionLabel="Create Job Posting"
          actionHref="/recruiter/jobs"
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Applications per Job Posting</CardTitle>
              <CardDescription>Live applicant count compared with vacancies</CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.applicationsPerJob}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="jobTitle" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="applications" name="Applications" fill="#2563EB" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="vacancies" name="Vacancies" fill="#10B981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Candidate Status Distribution</CardTitle>
              <CardDescription>Current pipeline breakdown across all company jobs</CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.statusDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Candidates" fill="#0F172A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
