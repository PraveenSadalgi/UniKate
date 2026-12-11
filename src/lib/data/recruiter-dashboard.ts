import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface RecruiterDashboardData {
  activeJobsCount: number;
  totalVacancies: number;
  totalApplications: number;
  shortlistedCount: number;
  upcomingInterviewsCount: number;
  completedInterviewsCount: number;
  selectedCount: number;
  funnel: Array<{ stage: string; count: number }>;
  recentApplications: Array<{
    id: string;
    status: string;
    submitted_at: string;
    jobTitle: string;
    studentName: string;
  }>;
}

export async function loadRecruiterDashboardData(
  companyId: string
): Promise<RecruiterDashboardData> {
  const supabase = await createSupabaseServerClient();

  const { data: jobs } = await supabase
    .from("jobs")
    .select("id, title, vacancies, status")
    .eq("company_id", companyId);

  const jobRows = jobs ?? [];
  const activeJobs = jobRows.filter((j) => j.status === "published");
  const totalVacancies = activeJobs.reduce(
    (sum, j) => sum + Number(j.vacancies ?? 0),
    0
  );
  const jobIds = jobRows.map((j) => j.id as string);

  const [appsRes, interviewsRes] = await Promise.all([
    jobIds.length > 0
      ? supabase
          .from("applications")
          .select(
            "id, status, submitted_at, job:jobs(title), student:profiles(full_name)"
          )
          .in("job_id", jobIds)
          .order("submitted_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    supabase
      .from("interview_sessions")
      .select("id, status")
      .eq("company_id", companyId),
  ]);

  const appRows = appsRes.data ?? [];
  const interviewRows = interviewsRes.data ?? [];

  const countByStatus = (status: string) =>
    appRows.filter((a) => a.status === status).length;

  const upcomingInterviewsCount = interviewRows.filter((s) =>
    ["scheduled", "checked_in", "waiting", "up_next", "in_progress"].includes(
      s.status as string
    )
  ).length;
  const completedInterviewsCount = interviewRows.filter(
    (s) => s.status === "completed"
  ).length;

  const recentApplications = appRows.slice(0, 6).map((row) => {
    const jobRel = Array.isArray(row.job) ? row.job[0] : row.job;
    const studentRel = Array.isArray(row.student) ? row.student[0] : row.student;
    return {
      id: row.id as string,
      status: row.status as string,
      submitted_at: row.submitted_at as string,
      jobTitle: (jobRel as { title?: string } | null)?.title ?? "Job",
      studentName:
        (studentRel as { full_name?: string } | null)?.full_name || "Candidate",
    };
  });

  return {
    activeJobsCount: activeJobs.length,
    totalVacancies,
    totalApplications: appRows.length,
    shortlistedCount: countByStatus("shortlisted"),
    upcomingInterviewsCount,
    completedInterviewsCount,
    selectedCount: countByStatus("selected"),
    funnel: [
      { stage: "Applied", count: appRows.length },
      { stage: "Under Review", count: countByStatus("under_review") },
      { stage: "Shortlisted", count: countByStatus("shortlisted") },
      {
        stage: "Interviewing",
        count: countByStatus("interview_scheduled") + countByStatus("interviewing"),
      },
      { stage: "Selected", count: countByStatus("selected") },
    ],
    recentApplications,
  };
}
