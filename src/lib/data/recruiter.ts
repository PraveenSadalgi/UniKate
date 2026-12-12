import { createSupabaseServerClient } from "@/lib/supabase/server";
import { computeRecruitmentRates } from "@/lib/validation/recruiter";
import type {
  ApplicationStatus,
  CompanyRole,
  CompanyRow,
  InvitationStatus,
  JobRow,
} from "@/types/database";

export interface CompanyTeamMemberView {
  id: string;
  user_id: string;
  role: CompanyRole;
  is_active: boolean;
  joined_at: string;
  fullName: string;
  email: string;
}

export interface CompanyInvitationView {
  id: string;
  email: string;
  role: CompanyRole;
  status: InvitationStatus;
  expires_at: string;
  created_at: string;
}

export interface CompanyJobView extends JobRow {
  eligibleCourses: Array<{ id: string; degree: string; specialization: string | null }>;
  requiredSkills: Array<{
    id: string;
    skill_name: string;
    normalized_name: string;
    is_mandatory: boolean;
  }>;
  applicationCount: number;
}

export interface RecruiterApplicationView {
  id: string;
  job_id: string;
  jobTitle: string;
  student_id: string;
  studentName: string;
  studentEmail: string;
  institution: string | null;
  degree: string | null;
  specialization: string | null;
  graduationYear: number | null;
  cgpa: number | null;
  skills: string[];
  status: ApplicationStatus;
  internal_remarks: string | null;
  resume_document_id: string | null;
  cover_letter: string | null;
  submitted_at: string;
  compatibilityScore: number | null;
  matchedSkills: string[];
  missingSkills: string[];
  statusHistory: Array<{
    id: string;
    from_status: string | null;
    to_status: string;
    note: string | null;
    created_at: string;
  }>;
  permittedDocuments: Array<{
    documentId: string;
    title: string;
    category: string;
    expiresAt: string | null;
  }>;
  pendingDocRequests: Array<{
    id: string;
    category: string | null;
    purpose: string;
    status: string;
  }>;
}

export interface RecruiterAnalyticsData {
  totalJobs: number;
  activeJobs: number;
  activeDrivesCount: number;
  totalApplicants: number;
  shortlistedRatePercent: number;
  interviewCompletionRatePercent: number;
  selectionRatePercent: number;
  applicationsPerJob: Array<{ jobTitle: string; applications: number; vacancies: number }>;
  statusDistribution: Array<{ status: string; count: number }>;
}

export async function loadCompanyProfile(companyId: string): Promise<CompanyRow | null> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("companies")
    .select("*")
    .eq("id", companyId)
    .maybeSingle();
  return (data as CompanyRow | null) ?? null;
}

export async function loadCompanyTeamData(companyId: string): Promise<{
  members: CompanyTeamMemberView[];
  invitations: CompanyInvitationView[];
}> {
  const supabase = await createSupabaseServerClient();

  const [membersRes, invitesRes] = await Promise.all([
    supabase
      .from("company_members")
      .select("id, user_id, role, is_active, joined_at")
      .eq("company_id", companyId)
      .order("joined_at", { ascending: true }),
    supabase
      .from("company_invitations")
      .select("id, email, role, status, expires_at, created_at")
      .eq("company_id", companyId)
      .order("created_at", { ascending: false }),
  ]);

  const memberRows = membersRes.data ?? [];
  const memberUserIds = Array.from(
    new Set(memberRows.map((m) => m.user_id as string))
  );
  const memberProfilesRes =
    memberUserIds.length > 0
      ? await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", memberUserIds)
      : { data: [] };
  const memberProfileMap = new Map(
    (memberProfilesRes.data ?? []).map((p) => [
      p.id as string,
      {
        fullName: (p.full_name as string) || "Recruiter",
        email: (p.email as string) || "",
      },
    ])
  );

  const members: CompanyTeamMemberView[] = memberRows.map((m) => {
    const prof = memberProfileMap.get(m.user_id as string);
    return {
      id: m.id as string,
      user_id: m.user_id as string,
      role: m.role as CompanyRole,
      is_active: m.is_active as boolean,
      joined_at: m.joined_at as string,
      fullName: prof?.fullName ?? "Recruiter",
      email: prof?.email ?? "",
    };
  });

  return {
    members,
    invitations: (invitesRes.data ?? []) as CompanyInvitationView[],
  };
}

export async function loadCompanyJobs(companyId: string): Promise<CompanyJobView[]> {
  const supabase = await createSupabaseServerClient();
  const { data: jobs } = await supabase
    .from("jobs")
    .select(
      "*, eligible_courses:job_eligible_courses(id, degree, specialization), required_skills:job_required_skills(id, skill_name, normalized_name, is_mandatory), apps:applications(id)"
    )
    .eq("company_id", companyId)
    .order("created_at", { ascending: false });

  return (jobs ?? []).map((j) => ({
    ...(j as JobRow),
    eligibleCourses: (j.eligible_courses ?? []) as CompanyJobView["eligibleCourses"],
    requiredSkills: (j.required_skills ?? []) as CompanyJobView["requiredSkills"],
    applicationCount: Array.isArray(j.apps) ? j.apps.length : 0,
  }));
}

export async function loadRecruiterApplications(
  companyId: string
): Promise<RecruiterApplicationView[]> {
  const supabase = await createSupabaseServerClient();

  const { data: companyJobs } = await supabase
    .from("jobs")
    .select("id, title")
    .eq("company_id", companyId);

  const jobMap = new Map<string, string>(
    (companyJobs ?? []).map((j) => [j.id as string, j.title as string])
  );
  const jobIds = Array.from(jobMap.keys());
  if (jobIds.length === 0) return [];

  const { data: appRows } = await supabase
    .from("applications")
    .select("*")
    .in("job_id", jobIds)
    .order("submitted_at", { ascending: false });

  const apps = appRows ?? [];
  if (apps.length === 0) return [];

  const studentIds = Array.from(new Set(apps.map((a) => a.student_id as string)));
  const appIds = apps.map((a) => a.id as string);

  const [
    profilesRes,
    studentProfilesRes,
    skillsRes,
    compatRes,
    historyRes,
    permsRes,
    docReqsRes,
  ] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email").in("id", studentIds),
    supabase
      .from("student_profiles")
      .select("user_id, institution, degree, specialization, graduation_year, cgpa")
      .in("user_id", studentIds),
    supabase
      .from("student_skills")
      .select("student_id, skill_name")
      .in("student_id", studentIds),
    supabase
      .from("job_compatibility_results")
      .select("job_id, student_id, total_score, matched_skills, missing_skills")
      .in("job_id", jobIds)
      .in("student_id", studentIds),
    supabase
      .from("application_status_history")
      .select("id, application_id, from_status, to_status, note, created_at")
      .in("application_id", appIds)
      .order("created_at", { ascending: false }),
    supabase
      .from("document_permissions")
      .select("document_id, student_id, expires_at, doc:documents(title, category)")
      .eq("company_id", companyId)
      .is("revoked_at", null)
      .in("student_id", studentIds),
    supabase
      .from("document_sharing_requests")
      .select("id, student_id, requested_category, purpose, status")
      .eq("company_id", companyId)
      .in("student_id", studentIds),
  ]);

  const profMap = new Map(
    (profilesRes.data ?? []).map((p) => [
      p.id as string,
      { fullName: (p.full_name as string) || "Student", email: p.email as string },
    ])
  );
  const spMap = new Map(
    (studentProfilesRes.data ?? []).map((sp) => [sp.user_id as string, sp])
  );
  const skillsMap = new Map<string, string[]>();
  for (const s of skillsRes.data ?? []) {
    const sid = s.student_id as string;
    const list = skillsMap.get(sid) ?? [];
    list.push(s.skill_name as string);
    skillsMap.set(sid, list);
  }
  const compatMap = new Map(
    (compatRes.data ?? []).map((c) => [`${c.job_id}:${c.student_id}`, c])
  );

  const nowMs = Date.now();

  return apps.map((a) => {
    const sid = a.student_id as string;
    const jid = a.job_id as string;
    const prof = profMap.get(sid);
    const sp = spMap.get(sid);
    const compat = compatMap.get(`${jid}:${sid}`);

    const history = (historyRes.data ?? [])
      .filter((h) => h.application_id === a.id)
      .map((h) => ({
        id: h.id as string,
        from_status: (h.from_status as string | null) ?? null,
        to_status: h.to_status as string,
        note: (h.note as string | null) ?? null,
        created_at: h.created_at as string,
      }));

    const permittedDocs = (permsRes.data ?? [])
      .filter(
        (p) =>
          p.student_id === sid &&
          (!p.expires_at || new Date(p.expires_at as string).getTime() > nowMs)
      )
      .map((p) => {
        const d = Array.isArray(p.doc) ? p.doc[0] : p.doc;
        return {
          documentId: p.document_id as string,
          title: (d as { title?: string } | null)?.title ?? "Shared Document",
          category: (d as { category?: string } | null)?.category ?? "other",
          expiresAt: (p.expires_at as string | null) ?? null,
        };
      });

    const pendingDocReqs = (docReqsRes.data ?? [])
      .filter((r) => r.student_id === sid)
      .map((r) => ({
        id: r.id as string,
        category: (r.requested_category as string | null) ?? null,
        purpose: r.purpose as string,
        status: r.status as string,
      }));

    return {
      id: a.id as string,
      job_id: jid,
      jobTitle: jobMap.get(jid) ?? "Role",
      student_id: sid,
      studentName: prof?.fullName ?? "Student",
      studentEmail: prof?.email ?? "",
      institution: (sp?.institution as string | null) ?? null,
      degree: (sp?.degree as string | null) ?? null,
      specialization: (sp?.specialization as string | null) ?? null,
      graduationYear: (sp?.graduation_year as number | null) ?? null,
      cgpa: (sp?.cgpa as number | null) ?? null,
      skills: skillsMap.get(sid) ?? [],
      status: a.status as ApplicationStatus,
      internal_remarks: (a.internal_remarks as string | null) ?? null,
      resume_document_id: (a.resume_document_id as string | null) ?? null,
      cover_letter: (a.cover_letter as string | null) ?? null,
      submitted_at: a.submitted_at as string,
      compatibilityScore:
        compat?.total_score !== undefined ? Number(compat.total_score) : null,
      matchedSkills: (compat?.matched_skills as string[]) ?? [],
      missingSkills: (compat?.missing_skills as string[]) ?? [],
      statusHistory: history,
      permittedDocuments: permittedDocs,
      pendingDocRequests: pendingDocReqs,
    };
  });
}

export async function loadRecruiterAnalytics(
  companyId: string
): Promise<RecruiterAnalyticsData> {
  const supabase = await createSupabaseServerClient();

  const { data: jobs } = await supabase
    .from("jobs")
    .select("id, title, vacancies, status, campus_drive_info")
    .eq("company_id", companyId);

  const jobList = jobs ?? [];
  const jobIds = jobList.map((j) => j.id as string);

  const [appsRes, sessionsRes] = await Promise.all([
    jobIds.length > 0
      ? supabase.from("applications").select("id, job_id, status").in("job_id", jobIds)
      : Promise.resolve({ data: [] }),
    supabase
      .from("interview_sessions")
      .select("id, status")
      .eq("company_id", companyId),
  ]);

  const apps = appsRes.data ?? [];
  const sessions = sessionsRes.data ?? [];

  const shortlistedOrBeyond = apps.filter((a) =>
    ["shortlisted", "interview_scheduled", "interviewing", "selected"].includes(
      a.status as string
    )
  ).length;
  const selectedCount = apps.filter((a) => a.status === "selected").length;
  const completedInterviews = sessions.filter((s) => s.status === "completed").length;

  const rates = computeRecruitmentRates({
    totalApplications: apps.length,
    shortlistedOrBeyondCount: shortlistedOrBeyond,
    scheduledInterviewsCount: sessions.length,
    completedInterviewsCount: completedInterviews,
    selectedCount,
  });

  const statuses: ApplicationStatus[] = [
    "applied",
    "under_review",
    "shortlisted",
    "interview_scheduled",
    "interviewing",
    "selected",
    "rejected",
    "withdrawn",
  ];

  return {
    totalJobs: jobList.length,
    activeJobs: jobList.filter((j) => j.status === "published").length,
    activeDrivesCount: jobList.filter(
      (j) => j.status === "published" && Boolean(j.campus_drive_info)
    ).length,
    totalApplicants: apps.length,
    shortlistedRatePercent: rates.shortlistRatePercent,
    interviewCompletionRatePercent: rates.interviewCompletionRatePercent,
    selectionRatePercent: rates.selectionRatePercent,
    applicationsPerJob: jobList.map((j) => ({
      jobTitle: String(j.title).slice(0, 28),
      applications: apps.filter((a) => a.job_id === j.id).length,
      vacancies: Number(j.vacancies ?? 1),
    })),
    statusDistribution: statuses.map((st) => ({
      status: st.replace("_", " "),
      count: apps.filter((a) => a.status === st).length,
    })),
  };
}
