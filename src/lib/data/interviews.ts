import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { calculateWaitingMetrics } from "@/lib/validation/interviews";
import type { InterviewStatus, RecommendationDecision } from "@/types/database";

export interface RecruiterPanelView {
  id: string;
  title: string;
  job_id: string | null;
  jobTitle: string | null;
  default_duration_minutes: number;
  instructions: string | null;
  members: Array<{ user_id: string; fullName: string; role_in_panel: string }>;
}

export interface RecruiterSessionView {
  id: string;
  application_id: string;
  job_id: string;
  jobTitle: string;
  panel_id: string | null;
  panelTitle: string | null;
  student_id: string;
  studentName: string;
  studentEmail: string;
  primary_interviewer_id: string;
  interviewerName: string;
  scheduled_start: string;
  scheduled_end: string;
  duration_minutes: number;
  status: InterviewStatus;
  queue_position: number | null;
  instructions: string | null;
  room_code: string;
  checked_in_at: string | null;
}

export interface RecruiterScheduleBundle {
  panels: RecruiterPanelView[];
  sessions: RecruiterSessionView[];
  interviewers: Array<{ user_id: string; fullName: string; role: string }>;
  schedulableApplications: Array<{
    applicationId: string;
    jobId: string;
    jobTitle: string;
    studentId: string;
    studentName: string;
    status: string;
  }>;
  jobs: Array<{ id: string; title: string }>;
}

export async function loadRecruiterInterviewsData(
  companyId: string
): Promise<RecruiterScheduleBundle> {
  const supabase = await createSupabaseServerClient();

  const [panelsRes, sessionsRes, membersRes, jobsRes] = await Promise.all([
    supabase
      .from("interview_panels")
      .select(
        "id, title, job_id, default_duration_minutes, instructions, job:jobs(title), members:panel_members(user_id, role_in_panel)"
      )
      .eq("company_id", companyId)
      .order("created_at", { ascending: false }),
    supabase
      .from("interview_sessions")
      .select("*")
      .eq("company_id", companyId)
      .order("scheduled_start", { ascending: true }),
    supabase
      .from("company_members")
      .select("user_id, role")
      .eq("company_id", companyId)
      .eq("is_active", true),
    supabase
      .from("jobs")
      .select("id, title")
      .eq("company_id", companyId)
      .order("created_at", { ascending: false }),
  ]);

  const jobRows = (jobsRes.data ?? []) as Array<{ id: string; title: string }>;
  const jobIds = jobRows.map((j) => j.id);
  const jobMap = new Map(jobRows.map((j) => [j.id, j.title]));

  const memberRows = (membersRes.data ?? []) as Array<{
    user_id: string;
    role: string;
  }>;
  const memberUserIds = Array.from(new Set(memberRows.map((m) => m.user_id)));
  const memberProfilesRes =
    memberUserIds.length > 0
      ? await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", memberUserIds)
      : { data: [] };
  const memberProfileMap = new Map(
    (memberProfilesRes.data ?? []).map((p) => [
      p.id as string,
      (p.full_name as string) || "Recruiter",
    ])
  );

  const interviewers = memberRows.map((m) => ({
    user_id: m.user_id,
    fullName: memberProfileMap.get(m.user_id) ?? "Recruiter",
    role: m.role,
  }));
  const memberNameMap = new Map(interviewers.map((i) => [i.user_id, i.fullName]));

  const panels: RecruiterPanelView[] = (panelsRes.data ?? []).map((p) => {
    const jRel = Array.isArray(p.job) ? p.job[0] : p.job;
    const rawMembers = (p.members ?? []) as Array<{
      user_id: string;
      role_in_panel: string;
    }>;
    return {
      id: p.id as string,
      title: p.title as string,
      job_id: (p.job_id as string | null) ?? null,
      jobTitle: (jRel as { title?: string } | null)?.title ?? null,
      default_duration_minutes: Number(p.default_duration_minutes ?? 30),
      instructions: (p.instructions as string | null) ?? null,
      members: rawMembers.map((rm) => ({
        user_id: rm.user_id,
        fullName: memberNameMap.get(rm.user_id) ?? "Interviewer",
        role_in_panel: rm.role_in_panel,
      })),
    };
  });
  const panelMap = new Map(panels.map((p) => [p.id, p.title]));

  const sessionRows = sessionsRes.data ?? [];
  const studentIds = Array.from(
    new Set(sessionRows.map((s) => s.student_id as string))
  );

  const [appsRes, studentProfsRes] = await Promise.all([
    jobIds.length > 0
      ? supabase
          .from("applications")
          .select("id, job_id, student_id, status, student:profiles(full_name)")
          .in("job_id", jobIds)
          .in("status", ["shortlisted", "under_review", "interview_scheduled"])
      : Promise.resolve({ data: [] }),
    studentIds.length > 0
      ? supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", studentIds)
      : Promise.resolve({ data: [] }),
  ]);

  const studentMap = new Map(
    (studentProfsRes.data ?? []).map((s) => [
      s.id as string,
      { fullName: (s.full_name as string) || "Candidate", email: s.email as string },
    ])
  );

  const sessions: RecruiterSessionView[] = sessionRows.map((s) => {
    const stu = studentMap.get(s.student_id as string);
    return {
      id: s.id as string,
      application_id: s.application_id as string,
      job_id: s.job_id as string,
      jobTitle: jobMap.get(s.job_id as string) ?? "Role",
      panel_id: (s.panel_id as string | null) ?? null,
      panelTitle: s.panel_id ? panelMap.get(s.panel_id as string) ?? null : null,
      student_id: s.student_id as string,
      studentName: stu?.fullName ?? "Candidate",
      studentEmail: stu?.email ?? "",
      primary_interviewer_id: s.primary_interviewer_id as string,
      interviewerName:
        memberNameMap.get(s.primary_interviewer_id as string) ?? "Interviewer",
      scheduled_start: s.scheduled_start as string,
      scheduled_end: s.scheduled_end as string,
      duration_minutes: Number(s.duration_minutes ?? 30),
      status: s.status as InterviewStatus,
      queue_position: (s.queue_position as number | null) ?? null,
      instructions: (s.instructions as string | null) ?? null,
      room_code: s.room_code as string,
      checked_in_at: (s.checked_in_at as string | null) ?? null,
    };
  });

  const schedulableApplications = (appsRes.data ?? []).map((a) => {
    const stuRel = Array.isArray(a.student) ? a.student[0] : a.student;
    return {
      applicationId: a.id as string,
      jobId: a.job_id as string,
      jobTitle: jobMap.get(a.job_id as string) ?? "Role",
      studentId: a.student_id as string,
      studentName:
        (stuRel as { full_name?: string } | null)?.full_name || "Candidate",
      status: a.status as string,
    };
  });

  return {
    panels,
    sessions,
    interviewers,
    schedulableApplications,
    jobs: jobRows,
  };
}

export interface StudentInterviewItem {
  id: string;
  companyName: string;
  jobTitle: string;
  scheduled_start: string;
  scheduled_end: string;
  duration_minutes: number;
  status: InterviewStatus;
  queue_position: number | null;
  candidatesAhead: number;
  estimatedWaitMinutes: number;
  instructions: string | null;
  checked_in_at: string | null;
  feedback: {
    recommendation: RecommendationDecision;
    student_visible_feedback: string | null;
    suggested_learning_topics: string[];
  } | null;
}

/**
 * Load a student's interviews and anonymized queue wait estimates.
 * Never leaks confidential info about other candidates.
 */
export async function loadStudentInterviewsData(
  studentId: string
): Promise<StudentInterviewItem[]> {
  const supabase = await createSupabaseServerClient();
  const { data: sessionRows } = await supabase
    .from("interview_sessions")
    .select(
      "id, company_id, job_id, panel_id, scheduled_start, scheduled_end, duration_minutes, status, queue_position, instructions, checked_in_at, company:companies(name), job:jobs(title)"
    )
    .eq("student_id", studentId)
    .order("scheduled_start", { ascending: true });

  const rows = sessionRows ?? [];
  if (rows.length === 0) return [];

  const sessionIds = rows.map((r) => r.id as string);
  const { data: feedbackRows } = await supabase
    .from("interview_feedback")
    .select(
      "session_id, recommendation, student_visible_feedback, suggested_learning_topics"
    )
    .in("session_id", sessionIds)
    .eq("share_with_student", true);

  const feedbackMap = new Map(
    (feedbackRows ?? []).map((f) => [
      f.session_id as string,
      {
        recommendation: f.recommendation as RecommendationDecision,
        student_visible_feedback:
          (f.student_visible_feedback as string | null) ?? null,
        suggested_learning_topics:
          (f.suggested_learning_topics as string[]) ?? [],
      },
    ])
  );

  // Use privileged client strictly for aggregate queue counts/durations without returning peer rows
  const admin =
    process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL
      ? createSupabaseAdminClient()
      : null;

  return Promise.all(
    rows.map(async (s) => {
      const compRel = Array.isArray(s.company) ? s.company[0] : s.company;
      const jobRel = Array.isArray(s.job) ? s.job[0] : s.job;
      const status = s.status as InterviewStatus;
      const queuePos = (s.queue_position as number | null) ?? null;

      let candidatesAhead = 0;
      let estimatedWaitMinutes = 0;

      if (
        admin &&
        ["checked_in", "waiting", "up_next"].includes(status)
      ) {
        let q = admin
          .from("interview_sessions")
          .select("duration_minutes, status, queue_position, scheduled_start")
          .eq("company_id", s.company_id as string)
          .in("status", ["checked_in", "waiting", "up_next", "in_progress"])
          .neq("id", s.id as string);

        if (s.panel_id) {
          q = q.eq("panel_id", s.panel_id as string);
        } else {
          q = q.eq("job_id", s.job_id as string);
        }

        const { data: peers } = await q;
        const ahead = (peers ?? []).filter((p) => {
          if (p.status === "in_progress") return true;
          if (queuePos !== null && p.queue_position !== null) {
            return Number(p.queue_position) < queuePos;
          }
          return (
            new Date(p.scheduled_start as string).getTime() <
            new Date(s.scheduled_start as string).getTime()
          );
        });

        const metrics = calculateWaitingMetrics({
          ownQueuePosition: queuePos,
          aheadActiveSessions: ahead.map((a) => ({
            durationMinutes: Number(a.duration_minutes ?? 30),
            status: a.status as InterviewStatus,
          })),
          defaultDurationMinutes: Number(s.duration_minutes ?? 30),
        });
        candidatesAhead = metrics.candidatesAhead;
        estimatedWaitMinutes = metrics.estimatedWaitMinutes;
      }

      return {
        id: s.id as string,
        companyName: (compRel as { name?: string } | null)?.name ?? "Company",
        jobTitle: (jobRel as { title?: string } | null)?.title ?? "Role",
        scheduled_start: s.scheduled_start as string,
        scheduled_end: s.scheduled_end as string,
        duration_minutes: Number(s.duration_minutes ?? 30),
        status,
        queue_position: queuePos,
        candidatesAhead,
        estimatedWaitMinutes,
        instructions: (s.instructions as string | null) ?? null,
        checked_in_at: (s.checked_in_at as string | null) ?? null,
        feedback: feedbackMap.get(s.id as string) ?? null,
      };
    })
  );
}
