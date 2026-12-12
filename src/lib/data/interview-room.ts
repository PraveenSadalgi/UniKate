import type { AuthenticatedContext } from "@/lib/auth/redirects";
import { hasActiveCompanyAccess } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  IntegrityEventType,
  InterviewStatus,
  RecommendationDecision,
} from "@/types/database";

export interface IntegrityEventItem {
  id: string;
  session_id: string;
  student_id: string;
  event_type: IntegrityEventType;
  occurred_at: string;
  duration_seconds: number | null;
  metadata: Record<string, unknown>;
}

export interface InterviewConsentView {
  id: string;
  monitoring_consented: boolean;
  accommodation_requested: boolean;
  accommodation_notes: string | null;
  consented_at: string;
}

export interface InterviewFeedbackView {
  id: string;
  technical_score: number | null;
  communication_score: number | null;
  problem_solving_score: number | null;
  strengths: string | null;
  areas_for_improvement: string | null;
  internal_remarks: string | null;
  recommendation: RecommendationDecision;
  share_with_student: boolean;
  student_visible_feedback: string | null;
  suggested_learning_topics: string[];
  submitted_at: string;
}

export interface InterviewRoomBundle {
  session: {
    id: string;
    company_id: string;
    job_id: string;
    application_id: string;
    student_id: string;
    primary_interviewer_id: string;
    status: InterviewStatus;
    scheduled_start: string;
    scheduled_end: string;
    duration_minutes: number;
    room_code: string;
    instructions: string | null;
    started_at: string | null;
    ended_at: string | null;
    jobTitle: string;
    companyName: string;
    studentName: string;
    interviewerName: string;
  };
  participantRole: "student" | "interviewer";
  consent: InterviewConsentView | null;
  integrityEvents: IntegrityEventItem[];
  feedback: InterviewFeedbackView | null;
}

export interface RecruiterIntegrityReportSession {
  id: string;
  jobTitle: string;
  studentName: string;
  studentEmail: string;
  interviewerName: string;
  status: InterviewStatus;
  scheduled_start: string;
  duration_minutes: number;
  consent: InterviewConsentView | null;
  events: IntegrityEventItem[];
  feedback: InterviewFeedbackView | null;
}

export function isAuthorizedSessionParticipant(
  ctx: AuthenticatedContext,
  session: {
    company_id: string;
    student_id: string;
    primary_interviewer_id: string;
  }
): "student" | "interviewer" | null {
  if (ctx.profile.role === "student" && session.student_id === ctx.userId) {
    return "student";
  }

  if (ctx.profile.role === "recruiter") {
    const isInterviewer = session.primary_interviewer_id === ctx.userId;
    const isManager = hasActiveCompanyAccess(ctx, session.company_id, [
      "company_owner",
      "hiring_manager",
    ]);
    const isCompanyInterviewer = hasActiveCompanyAccess(ctx, session.company_id, [
      "interviewer",
    ]);
    if ((isInterviewer && (isCompanyInterviewer || isManager)) || isManager) {
      return "interviewer";
    }
  }

  return null;
}

export async function loadAuthorizedInterviewRoom(
  sessionId: string,
  ctx: AuthenticatedContext
): Promise<InterviewRoomBundle | null> {
  const supabase = await createSupabaseServerClient();
  const { data: session } = await supabase
    .from("interview_sessions")
    .select(
      "id, company_id, job_id, application_id, student_id, primary_interviewer_id, status, scheduled_start, scheduled_end, duration_minutes, room_code, instructions, started_at, ended_at, job:jobs(title), company:companies(name)"
    )
    .eq("id", sessionId)
    .maybeSingle();

  if (!session) return null;

  const participantRole = isAuthorizedSessionParticipant(ctx, {
    company_id: session.company_id as string,
    student_id: session.student_id as string,
    primary_interviewer_id: session.primary_interviewer_id as string,
  });

  if (!participantRole) return null;

  const [profilesRes, consentRes, eventsRes, feedbackRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", [
        session.student_id as string,
        session.primary_interviewer_id as string,
      ]),
    supabase
      .from("interview_consent_records")
      .select(
        "id, monitoring_consented, accommodation_requested, accommodation_notes, consented_at"
      )
      .eq("session_id", sessionId)
      .eq("student_id", session.student_id as string)
      .maybeSingle(),
    participantRole === "interviewer"
      ? supabase
          .from("integrity_events")
          .select(
            "id, session_id, student_id, event_type, occurred_at, duration_seconds, metadata"
          )
          .eq("session_id", sessionId)
          .order("occurred_at", { ascending: true })
      : Promise.resolve({ data: [] }),
    supabase
      .from("interview_feedback")
      .select("*")
      .eq("session_id", sessionId)
      .maybeSingle(),
  ]);

  const profileMap = new Map(
    (profilesRes.data ?? []).map((p) => [
      p.id as string,
      (p.full_name as string) || "Participant",
    ])
  );

  const jobRel = Array.isArray(session.job) ? session.job[0] : session.job;
  const compRel = Array.isArray(session.company)
    ? session.company[0]
    : session.company;

  const rawFeedback = feedbackRes.data;
  let feedback: InterviewFeedbackView | null = null;
  if (rawFeedback) {
    const canSee =
      participantRole === "interviewer" || Boolean(rawFeedback.share_with_student);
    if (canSee) {
      feedback = {
        id: rawFeedback.id as string,
        technical_score: (rawFeedback.technical_score as number | null) ?? null,
        communication_score:
          (rawFeedback.communication_score as number | null) ?? null,
        problem_solving_score:
          (rawFeedback.problem_solving_score as number | null) ?? null,
        strengths:
          participantRole === "interviewer"
            ? ((rawFeedback.strengths as string | null) ?? null)
            : null,
        areas_for_improvement:
          participantRole === "interviewer"
            ? ((rawFeedback.areas_for_improvement as string | null) ?? null)
            : null,
        internal_remarks:
          participantRole === "interviewer"
            ? ((rawFeedback.internal_remarks as string | null) ?? null)
            : null,
        recommendation: rawFeedback.recommendation as RecommendationDecision,
        share_with_student: Boolean(rawFeedback.share_with_student),
        student_visible_feedback:
          (rawFeedback.student_visible_feedback as string | null) ?? null,
        suggested_learning_topics:
          (rawFeedback.suggested_learning_topics as string[]) ?? [],
        submitted_at: rawFeedback.submitted_at as string,
      };
    }
  }

  return {
    session: {
      id: session.id as string,
      company_id: session.company_id as string,
      job_id: session.job_id as string,
      application_id: session.application_id as string,
      student_id: session.student_id as string,
      primary_interviewer_id: session.primary_interviewer_id as string,
      status: session.status as InterviewStatus,
      scheduled_start: session.scheduled_start as string,
      scheduled_end: session.scheduled_end as string,
      duration_minutes: Number(session.duration_minutes ?? 30),
      room_code: session.room_code as string,
      instructions: (session.instructions as string | null) ?? null,
      started_at: (session.started_at as string | null) ?? null,
      ended_at: (session.ended_at as string | null) ?? null,
      jobTitle: (jobRel as { title?: string } | null)?.title ?? "Interview Session",
      companyName: (compRel as { name?: string } | null)?.name ?? "Company",
      studentName:
        profileMap.get(session.student_id as string) ?? "Candidate",
      interviewerName:
        profileMap.get(session.primary_interviewer_id as string) ?? "Interviewer",
    },
    participantRole,
    consent: consentRes.data
      ? {
          id: consentRes.data.id as string,
          monitoring_consented: Boolean(consentRes.data.monitoring_consented),
          accommodation_requested: Boolean(
            consentRes.data.accommodation_requested
          ),
          accommodation_notes:
            (consentRes.data.accommodation_notes as string | null) ?? null,
          consented_at: consentRes.data.consented_at as string,
        }
      : null,
    integrityEvents: (eventsRes.data ?? []).map((e) => ({
      id: e.id as string,
      session_id: e.session_id as string,
      student_id: e.student_id as string,
      event_type: e.event_type as IntegrityEventType,
      occurred_at: e.occurred_at as string,
      duration_seconds: (e.duration_seconds as number | null) ?? null,
      metadata: (e.metadata as Record<string, unknown>) ?? {},
    })),
    feedback,
  };
}

export async function loadRecruiterIntegrityReports(
  companyId: string
): Promise<RecruiterIntegrityReportSession[]> {
  const supabase = await createSupabaseServerClient();
  const { data: sessionRows } = await supabase
    .from("interview_sessions")
    .select(
      "id, job_id, student_id, primary_interviewer_id, status, scheduled_start, duration_minutes, job:jobs(title)"
    )
    .eq("company_id", companyId)
    .order("scheduled_start", { ascending: false });

  const rows = sessionRows ?? [];
  if (rows.length === 0) return [];

  const sessionIds = rows.map((r) => r.id as string);
  const profileIds = Array.from(
    new Set(
      rows.flatMap((r) => [
        r.student_id as string,
        r.primary_interviewer_id as string,
      ])
    )
  );

  const [profilesRes, consentsRes, eventsRes, feedbackRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, email")
      .in("id", profileIds),
    supabase
      .from("interview_consent_records")
      .select(
        "id, session_id, monitoring_consented, accommodation_requested, accommodation_notes, consented_at"
      )
      .in("session_id", sessionIds),
    supabase
      .from("integrity_events")
      .select(
        "id, session_id, student_id, event_type, occurred_at, duration_seconds, metadata"
      )
      .in("session_id", sessionIds)
      .order("occurred_at", { ascending: true }),
    supabase
      .from("interview_feedback")
      .select("*")
      .in("session_id", sessionIds),
  ]);

  const profileMap = new Map(
    (profilesRes.data ?? []).map((p) => [
      p.id as string,
      {
        fullName: (p.full_name as string) || "Participant",
        email: (p.email as string) || "",
      },
    ])
  );

  const consentMap = new Map(
    (consentsRes.data ?? []).map((c) => [
      c.session_id as string,
      {
        id: c.id as string,
        monitoring_consented: Boolean(c.monitoring_consented),
        accommodation_requested: Boolean(c.accommodation_requested),
        accommodation_notes: (c.accommodation_notes as string | null) ?? null,
        consented_at: c.consented_at as string,
      },
    ])
  );

  const eventsBySession = new Map<string, IntegrityEventItem[]>();
  for (const e of eventsRes.data ?? []) {
    const sid = e.session_id as string;
    const arr = eventsBySession.get(sid) ?? [];
    arr.push({
      id: e.id as string,
      session_id: sid,
      student_id: e.student_id as string,
      event_type: e.event_type as IntegrityEventType,
      occurred_at: e.occurred_at as string,
      duration_seconds: (e.duration_seconds as number | null) ?? null,
      metadata: (e.metadata as Record<string, unknown>) ?? {},
    });
    eventsBySession.set(sid, arr);
  }

  const feedbackMap = new Map(
    (feedbackRes.data ?? []).map((f) => [
      f.session_id as string,
      {
        id: f.id as string,
        technical_score: (f.technical_score as number | null) ?? null,
        communication_score: (f.communication_score as number | null) ?? null,
        problem_solving_score:
          (f.problem_solving_score as number | null) ?? null,
        strengths: (f.strengths as string | null) ?? null,
        areas_for_improvement:
          (f.areas_for_improvement as string | null) ?? null,
        internal_remarks: (f.internal_remarks as string | null) ?? null,
        recommendation: f.recommendation as RecommendationDecision,
        share_with_student: Boolean(f.share_with_student),
        student_visible_feedback:
          (f.student_visible_feedback as string | null) ?? null,
        suggested_learning_topics:
          (f.suggested_learning_topics as string[]) ?? [],
        submitted_at: f.submitted_at as string,
      },
    ])
  );

  return rows.map((r) => {
    const jobRel = Array.isArray(r.job) ? r.job[0] : r.job;
    const stu = profileMap.get(r.student_id as string);
    const inter = profileMap.get(r.primary_interviewer_id as string);
    return {
      id: r.id as string,
      jobTitle: (jobRel as { title?: string } | null)?.title ?? "Role",
      studentName: stu?.fullName ?? "Candidate",
      studentEmail: stu?.email ?? "",
      interviewerName: inter?.fullName ?? "Interviewer",
      status: r.status as InterviewStatus,
      scheduled_start: r.scheduled_start as string,
      duration_minutes: Number(r.duration_minutes ?? 30),
      consent: consentMap.get(r.id as string) ?? null,
      events: eventsBySession.get(r.id as string) ?? [],
      feedback: feedbackMap.get(r.id as string) ?? null,
    };
  });
}
