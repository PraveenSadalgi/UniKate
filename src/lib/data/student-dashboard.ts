import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface StudentDashboardData {
  profileCompletion: number;
  documentCount: number;
  skillCount: number;
  achievementCount: number;
  publishedJobs: Array<{
    id: string;
    title: string;
    location: string;
    employment_type: string;
    companyName: string;
  }>;
  recentVideos: Array<{
    id: string;
    title: string;
    topic: string;
    duration_seconds: number;
    created_at: string;
  }>;
  upcomingInterviews: Array<{
    id: string;
    scheduled_start: string;
    status: string;
    jobTitle: string;
  }>;
  recentApplications: Array<{
    id: string;
    status: string;
    submitted_at: string;
    jobTitle: string;
  }>;
  recentNotifications: Array<{
    id: string;
    title: string;
    body: string;
    action_url: string | null;
    is_read: boolean;
    created_at: string;
  }>;
}

export async function loadStudentDashboardData(
  studentId: string
): Promise<StudentDashboardData> {
  const supabase = await createSupabaseServerClient();

  const [
    studentProfileRes,
    docsCountRes,
    skillsCountRes,
    achievementsCountRes,
    jobsRes,
    videosRes,
    interviewsRes,
    appsRes,
    notificationsRes,
  ] = await Promise.all([
    supabase
      .from("student_profiles")
      .select("profile_completion_score")
      .eq("user_id", studentId)
      .maybeSingle(),
    supabase
      .from("documents")
      .select("id", { count: "exact", head: true })
      .eq("student_id", studentId),
    supabase
      .from("student_skills")
      .select("id", { count: "exact", head: true })
      .eq("student_id", studentId),
    supabase
      .from("achievements")
      .select("id", { count: "exact", head: true })
      .eq("student_id", studentId),
    supabase
      .from("jobs")
      .select("id, title, location, employment_type, company:companies(name)")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(4),
    supabase
      .from("generated_videos")
      .select("id, title, topic, duration_seconds, created_at")
      .eq("student_id", studentId)
      .order("created_at", { ascending: false })
      .limit(4),
    supabase
      .from("interview_sessions")
      .select("id, scheduled_start, status, job:jobs(title)")
      .eq("student_id", studentId)
      .in("status", ["scheduled", "checked_in", "waiting", "up_next", "in_progress"])
      .order("scheduled_start", { ascending: true })
      .limit(4),
    supabase
      .from("applications")
      .select("id, status, submitted_at, job:jobs(title)")
      .eq("student_id", studentId)
      .order("submitted_at", { ascending: false })
      .limit(5),
    supabase
      .from("notifications")
      .select("id, title, body, action_url, is_read, created_at")
      .eq("user_id", studentId)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const publishedJobs = (jobsRes.data ?? []).map((row) => {
    const companyRel = Array.isArray(row.company) ? row.company[0] : row.company;
    return {
      id: row.id as string,
      title: row.title as string,
      location: row.location as string,
      employment_type: row.employment_type as string,
      companyName: (companyRel as { name?: string } | null)?.name ?? "Company",
    };
  });

  const upcomingInterviews = (interviewsRes.data ?? []).map((row) => {
    const jobRel = Array.isArray(row.job) ? row.job[0] : row.job;
    return {
      id: row.id as string,
      scheduled_start: row.scheduled_start as string,
      status: row.status as string,
      jobTitle: (jobRel as { title?: string } | null)?.title ?? "Interview",
    };
  });

  const recentApplications = (appsRes.data ?? []).map((row) => {
    const jobRel = Array.isArray(row.job) ? row.job[0] : row.job;
    return {
      id: row.id as string,
      status: row.status as string,
      submitted_at: row.submitted_at as string,
      jobTitle: (jobRel as { title?: string } | null)?.title ?? "Job Application",
    };
  });

  return {
    profileCompletion: Number(studentProfileRes.data?.profile_completion_score ?? 0),
    documentCount: docsCountRes.count ?? 0,
    skillCount: skillsCountRes.count ?? 0,
    achievementCount: achievementsCountRes.count ?? 0,
    publishedJobs,
    recentVideos: (videosRes.data ?? []) as StudentDashboardData["recentVideos"],
    upcomingInterviews,
    recentApplications,
    recentNotifications: (notificationsRes.data ?? []) as StudentDashboardData["recentNotifications"],
  };
}
