-- ============================================================================
-- Migration 0010: Row Level Security (RLS) Policies Across All Tables
-- ============================================================================

-- Enable RLS on every public table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.education_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.internships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_sharing_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_access_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_eligible_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_required_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_compatibility_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_generation_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generated_videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_question_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_panels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.panel_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integrity_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- Profiles & Student Career Data
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
CREATE POLICY "profiles_select" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR public.can_company_view_student(id)
    OR EXISTS (
      SELECT 1
      FROM public.company_members cm_me
      JOIN public.company_members cm_them ON cm_them.company_id = cm_me.company_id
      WHERE cm_me.user_id = auth.uid()
        AND cm_me.is_active = true
        AND cm_them.user_id = profiles.id
        AND cm_them.is_active = true
    )
  );

DROP POLICY IF EXISTS "profiles_update_self" ON public.profiles;
CREATE POLICY "profiles_update_self" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "student_profiles_select" ON public.student_profiles;
CREATE POLICY "student_profiles_select" ON public.student_profiles
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR passport_public = true
    OR public.can_company_view_student(user_id)
  );

DROP POLICY IF EXISTS "student_profiles_write_self" ON public.student_profiles;
CREATE POLICY "student_profiles_write_self" ON public.student_profiles
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Shared policy macro pattern for student-owned academic portfolio tables
DROP POLICY IF EXISTS "education_records_select" ON public.education_records;
CREATE POLICY "education_records_select" ON public.education_records
  FOR SELECT TO authenticated
  USING (student_id = auth.uid() OR public.can_company_view_student(student_id));

DROP POLICY IF EXISTS "education_records_write" ON public.education_records;
CREATE POLICY "education_records_write" ON public.education_records
  FOR ALL TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "student_skills_select" ON public.student_skills;
CREATE POLICY "student_skills_select" ON public.student_skills
  FOR SELECT TO authenticated
  USING (student_id = auth.uid() OR public.can_company_view_student(student_id));

DROP POLICY IF EXISTS "student_skills_write" ON public.student_skills;
CREATE POLICY "student_skills_write" ON public.student_skills
  FOR ALL TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "certifications_select" ON public.certifications;
CREATE POLICY "certifications_select" ON public.certifications
  FOR SELECT TO authenticated
  USING (student_id = auth.uid() OR public.can_company_view_student(student_id));

DROP POLICY IF EXISTS "certifications_write" ON public.certifications;
CREATE POLICY "certifications_write" ON public.certifications
  FOR ALL TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "internships_select" ON public.internships;
CREATE POLICY "internships_select" ON public.internships
  FOR SELECT TO authenticated
  USING (student_id = auth.uid() OR public.can_company_view_student(student_id));

DROP POLICY IF EXISTS "internships_write" ON public.internships;
CREATE POLICY "internships_write" ON public.internships
  FOR ALL TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "projects_select" ON public.projects;
CREATE POLICY "projects_select" ON public.projects
  FOR SELECT TO authenticated
  USING (student_id = auth.uid() OR public.can_company_view_student(student_id));

DROP POLICY IF EXISTS "projects_write" ON public.projects;
CREATE POLICY "projects_write" ON public.projects
  FOR ALL TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "achievements_select" ON public.achievements;
CREATE POLICY "achievements_select" ON public.achievements
  FOR SELECT TO authenticated
  USING (student_id = auth.uid() OR public.can_company_view_student(student_id));

DROP POLICY IF EXISTS "achievements_write" ON public.achievements;
CREATE POLICY "achievements_write" ON public.achievements
  FOR ALL TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

-- ----------------------------------------------------------------------------
-- Academic Document Vault & Consent-Based Sharing
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "documents_select" ON public.documents;
CREATE POLICY "documents_select" ON public.documents
  FOR SELECT TO authenticated
  USING (
    student_id = auth.uid()
    OR public.has_valid_document_permission(id)
  );

DROP POLICY IF EXISTS "documents_insert_self" ON public.documents;
CREATE POLICY "documents_insert_self" ON public.documents
  FOR INSERT TO authenticated
  WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "documents_update_self" ON public.documents;
CREATE POLICY "documents_update_self" ON public.documents
  FOR UPDATE TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "documents_delete_self" ON public.documents;
CREATE POLICY "documents_delete_self" ON public.documents
  FOR DELETE TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS "doc_requests_select" ON public.document_sharing_requests;
CREATE POLICY "doc_requests_select" ON public.document_sharing_requests
  FOR SELECT TO authenticated
  USING (
    student_id = auth.uid()
    OR public.has_company_role(company_id, ARRAY['company_owner', 'hiring_manager']::public.company_role[])
  );

DROP POLICY IF EXISTS "doc_requests_insert_recruiter" ON public.document_sharing_requests;
CREATE POLICY "doc_requests_insert_recruiter" ON public.document_sharing_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    requested_by = auth.uid()
    AND public.has_company_role(company_id, ARRAY['company_owner', 'hiring_manager']::public.company_role[])
  );

DROP POLICY IF EXISTS "doc_requests_update_student" ON public.document_sharing_requests;
CREATE POLICY "doc_requests_update_student" ON public.document_sharing_requests
  FOR UPDATE TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "doc_permissions_select" ON public.document_permissions;
CREATE POLICY "doc_permissions_select" ON public.document_permissions
  FOR SELECT TO authenticated
  USING (
    student_id = auth.uid()
    OR public.has_company_role(company_id, ARRAY['company_owner', 'hiring_manager']::public.company_role[])
  );

DROP POLICY IF EXISTS "doc_permissions_write_student" ON public.document_permissions;
CREATE POLICY "doc_permissions_write_student" ON public.document_permissions
  FOR ALL TO authenticated
  USING (student_id = auth.uid() AND granted_by = auth.uid())
  WITH CHECK (student_id = auth.uid() AND granted_by = auth.uid());

DROP POLICY IF EXISTS "doc_access_logs_select" ON public.document_access_logs;
CREATE POLICY "doc_access_logs_select" ON public.document_access_logs
  FOR SELECT TO authenticated
  USING (
    student_id = auth.uid()
    OR accessor_id = auth.uid()
    OR (company_id IS NOT NULL AND public.has_company_role(company_id, ARRAY['company_owner']::public.company_role[]))
  );

-- ----------------------------------------------------------------------------
-- Companies, Members & Recruitment
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "companies_select" ON public.companies;
CREATE POLICY "companies_select" ON public.companies
  FOR SELECT TO authenticated
  USING (
    public.is_company_member(id)
    OR EXISTS (
      SELECT 1 FROM public.jobs j
      WHERE j.company_id = companies.id AND j.status = 'published'
    )
  );

DROP POLICY IF EXISTS "companies_update_owner" ON public.companies;
CREATE POLICY "companies_update_owner" ON public.companies
  FOR UPDATE TO authenticated
  USING (public.has_company_role(id, ARRAY['company_owner']::public.company_role[]))
  WITH CHECK (public.has_company_role(id, ARRAY['company_owner']::public.company_role[]));

DROP POLICY IF EXISTS "company_members_select" ON public.company_members;
CREATE POLICY "company_members_select" ON public.company_members
  FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));

DROP POLICY IF EXISTS "company_members_manage_owner" ON public.company_members;
CREATE POLICY "company_members_manage_owner" ON public.company_members
  FOR ALL TO authenticated
  USING (public.has_company_role(company_id, ARRAY['company_owner']::public.company_role[]))
  WITH CHECK (public.has_company_role(company_id, ARRAY['company_owner']::public.company_role[]));

DROP POLICY IF EXISTS "company_invitations_manage_owner" ON public.company_invitations;
CREATE POLICY "company_invitations_manage_owner" ON public.company_invitations
  FOR ALL TO authenticated
  USING (public.has_company_role(company_id, ARRAY['company_owner']::public.company_role[]))
  WITH CHECK (public.has_company_role(company_id, ARRAY['company_owner']::public.company_role[]));

DROP POLICY IF EXISTS "jobs_select" ON public.jobs;
CREATE POLICY "jobs_select" ON public.jobs
  FOR SELECT TO authenticated
  USING (
    status = 'published'
    OR public.is_company_member(company_id)
  );

DROP POLICY IF EXISTS "jobs_insert_recruiter" ON public.jobs;
CREATE POLICY "jobs_insert_recruiter" ON public.jobs
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND public.has_company_role(company_id, ARRAY['company_owner', 'hiring_manager']::public.company_role[])
  );

DROP POLICY IF EXISTS "jobs_update_recruiter" ON public.jobs;
CREATE POLICY "jobs_update_recruiter" ON public.jobs
  FOR UPDATE TO authenticated
  USING (public.can_manage_job(id))
  WITH CHECK (public.can_manage_job(id));

DROP POLICY IF EXISTS "jobs_delete_owner" ON public.jobs;
CREATE POLICY "jobs_delete_owner" ON public.jobs
  FOR DELETE TO authenticated
  USING (public.has_company_role(company_id, ARRAY['company_owner']::public.company_role[]));

DROP POLICY IF EXISTS "job_assignments_select" ON public.job_assignments;
CREATE POLICY "job_assignments_select" ON public.job_assignments
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.jobs j
      WHERE j.id = job_assignments.job_id
        AND public.has_company_role(j.company_id, ARRAY['company_owner']::public.company_role[])
    )
  );

DROP POLICY IF EXISTS "job_assignments_manage_owner" ON public.job_assignments;
CREATE POLICY "job_assignments_manage_owner" ON public.job_assignments
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.jobs j
      WHERE j.id = job_assignments.job_id
        AND public.has_company_role(j.company_id, ARRAY['company_owner']::public.company_role[])
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.jobs j
      WHERE j.id = job_assignments.job_id
        AND public.has_company_role(j.company_id, ARRAY['company_owner']::public.company_role[])
    )
  );

DROP POLICY IF EXISTS "job_eligible_courses_select" ON public.job_eligible_courses;
CREATE POLICY "job_eligible_courses_select" ON public.job_eligible_courses
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.jobs j
      WHERE j.id = job_eligible_courses.job_id
        AND (j.status = 'published' OR public.is_company_member(j.company_id))
    )
  );

DROP POLICY IF EXISTS "job_eligible_courses_write" ON public.job_eligible_courses;
CREATE POLICY "job_eligible_courses_write" ON public.job_eligible_courses
  FOR ALL TO authenticated
  USING (public.can_manage_job(job_id))
  WITH CHECK (public.can_manage_job(job_id));

DROP POLICY IF EXISTS "job_required_skills_select" ON public.job_required_skills;
CREATE POLICY "job_required_skills_select" ON public.job_required_skills
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.jobs j
      WHERE j.id = job_required_skills.job_id
        AND (j.status = 'published' OR public.is_company_member(j.company_id))
    )
  );

DROP POLICY IF EXISTS "job_required_skills_write" ON public.job_required_skills;
CREATE POLICY "job_required_skills_write" ON public.job_required_skills
  FOR ALL TO authenticated
  USING (public.can_manage_job(job_id))
  WITH CHECK (public.can_manage_job(job_id));

DROP POLICY IF EXISTS "saved_jobs_owner" ON public.saved_jobs;
CREATE POLICY "saved_jobs_owner" ON public.saved_jobs
  FOR ALL TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "applications_select" ON public.applications;
CREATE POLICY "applications_select" ON public.applications
  FOR SELECT TO authenticated
  USING (
    student_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.jobs j
      WHERE j.id = applications.job_id
        AND public.has_company_role(j.company_id, ARRAY['company_owner', 'hiring_manager']::public.company_role[])
    )
    OR EXISTS (
      SELECT 1 FROM public.interview_sessions s
      WHERE s.application_id = applications.id
        AND s.primary_interviewer_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "applications_insert_student" ON public.applications;
CREATE POLICY "applications_insert_student" ON public.applications
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.jobs j WHERE j.id = applications.job_id AND j.status = 'published')
  );

DROP POLICY IF EXISTS "applications_update" ON public.applications;
CREATE POLICY "applications_update" ON public.applications
  FOR UPDATE TO authenticated
  USING (
    student_id = auth.uid()
    OR public.can_manage_job(job_id)
  )
  WITH CHECK (
    student_id = auth.uid()
    OR public.can_manage_job(job_id)
  );

DROP POLICY IF EXISTS "app_history_select" ON public.application_status_history;
CREATE POLICY "app_history_select" ON public.application_status_history
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.applications a
      WHERE a.id = application_status_history.application_id
        AND (a.student_id = auth.uid() OR public.can_manage_job(a.job_id))
    )
  );

DROP POLICY IF EXISTS "app_history_insert" ON public.application_status_history;
CREATE POLICY "app_history_insert" ON public.application_status_history
  FOR INSERT TO authenticated
  WITH CHECK (
    changed_by = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.applications a
      WHERE a.id = application_status_history.application_id
        AND (a.student_id = auth.uid() OR public.can_manage_job(a.job_id))
    )
  );

DROP POLICY IF EXISTS "job_compat_select" ON public.job_compatibility_results;
CREATE POLICY "job_compat_select" ON public.job_compatibility_results
  FOR SELECT TO authenticated
  USING (
    student_id = auth.uid()
    OR public.can_manage_job(job_id)
  );

-- ----------------------------------------------------------------------------
-- AI Learning & Quizzes (answer keys strictly denied to clients)
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "learning_requests_student" ON public.learning_generation_requests;
CREATE POLICY "learning_requests_student" ON public.learning_generation_requests
  FOR ALL TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "generated_videos_student" ON public.generated_videos;
CREATE POLICY "generated_videos_student" ON public.generated_videos
  FOR SELECT TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS "generated_videos_delete_student" ON public.generated_videos;
CREATE POLICY "generated_videos_delete_student" ON public.generated_videos
  FOR DELETE TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS "quizzes_student_select" ON public.quizzes;
CREATE POLICY "quizzes_student_select" ON public.quizzes
  FOR SELECT TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS "quiz_questions_student_select" ON public.quiz_questions;
CREATE POLICY "quiz_questions_student_select" ON public.quiz_questions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.quizzes q
      WHERE q.id = quiz_questions.quiz_id
        AND q.student_id = auth.uid()
    )
  );

-- quiz_question_answers has RLS enabled with ZERO client policies:
-- only service_role (worker/server) and submit_quiz_attempt() SECURITY DEFINER can read it.

DROP POLICY IF EXISTS "quiz_attempts_student_select" ON public.quiz_attempts;
CREATE POLICY "quiz_attempts_student_select" ON public.quiz_attempts
  FOR SELECT TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS "quiz_answers_student_select" ON public.quiz_answers;
CREATE POLICY "quiz_answers_student_select" ON public.quiz_answers
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.quiz_attempts qa
      WHERE qa.id = quiz_answers.attempt_id
        AND qa.student_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- Interviews, Queues & Responsible Integrity Monitoring
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "interview_panels_select" ON public.interview_panels;
CREATE POLICY "interview_panels_select" ON public.interview_panels
  FOR SELECT TO authenticated
  USING (public.is_company_member(company_id));

DROP POLICY IF EXISTS "interview_panels_write" ON public.interview_panels;
CREATE POLICY "interview_panels_write" ON public.interview_panels
  FOR ALL TO authenticated
  USING (public.has_company_role(company_id, ARRAY['company_owner', 'hiring_manager']::public.company_role[]))
  WITH CHECK (public.has_company_role(company_id, ARRAY['company_owner', 'hiring_manager']::public.company_role[]));

DROP POLICY IF EXISTS "panel_members_select" ON public.panel_members;
CREATE POLICY "panel_members_select" ON public.panel_members
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.interview_panels ip
      WHERE ip.id = panel_members.panel_id
        AND public.is_company_member(ip.company_id)
    )
  );

DROP POLICY IF EXISTS "panel_members_write" ON public.panel_members;
CREATE POLICY "panel_members_write" ON public.panel_members
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.interview_panels ip
      WHERE ip.id = panel_members.panel_id
        AND public.has_company_role(ip.company_id, ARRAY['company_owner', 'hiring_manager']::public.company_role[])
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.interview_panels ip
      WHERE ip.id = panel_members.panel_id
        AND public.has_company_role(ip.company_id, ARRAY['company_owner', 'hiring_manager']::public.company_role[])
    )
  );

-- Students only see their OWN interview sessions (never other candidates' confidential info)
DROP POLICY IF EXISTS "interview_sessions_select" ON public.interview_sessions;
CREATE POLICY "interview_sessions_select" ON public.interview_sessions
  FOR SELECT TO authenticated
  USING (public.is_interview_participant(id));

DROP POLICY IF EXISTS "interview_sessions_write_recruiter" ON public.interview_sessions;
CREATE POLICY "interview_sessions_write_recruiter" ON public.interview_sessions
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND public.has_company_role(company_id, ARRAY['company_owner', 'hiring_manager']::public.company_role[])
  );

DROP POLICY IF EXISTS "interview_sessions_update_recruiter" ON public.interview_sessions;
CREATE POLICY "interview_sessions_update_recruiter" ON public.interview_sessions
  FOR UPDATE TO authenticated
  USING (
    primary_interviewer_id = auth.uid()
    OR public.has_company_role(company_id, ARRAY['company_owner', 'hiring_manager']::public.company_role[])
  )
  WITH CHECK (
    primary_interviewer_id = auth.uid()
    OR public.has_company_role(company_id, ARRAY['company_owner', 'hiring_manager']::public.company_role[])
  );

DROP POLICY IF EXISTS "interview_consent_select" ON public.interview_consent_records;
CREATE POLICY "interview_consent_select" ON public.interview_consent_records
  FOR SELECT TO authenticated
  USING (
    student_id = auth.uid()
    OR public.is_interview_participant(session_id)
  );

DROP POLICY IF EXISTS "interview_consent_insert_student" ON public.interview_consent_records;
CREATE POLICY "interview_consent_insert_student" ON public.interview_consent_records
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.interview_sessions s
      WHERE s.id = interview_consent_records.session_id
        AND s.student_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "integrity_events_select" ON public.integrity_events;
CREATE POLICY "integrity_events_select" ON public.integrity_events
  FOR SELECT TO authenticated
  USING (public.is_interview_participant(session_id));

DROP POLICY IF EXISTS "integrity_events_insert_student" ON public.integrity_events;
CREATE POLICY "integrity_events_insert_student" ON public.integrity_events
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.interview_sessions s
      JOIN public.interview_consent_records c ON c.session_id = s.id AND c.student_id = auth.uid()
      WHERE s.id = integrity_events.session_id
        AND s.student_id = auth.uid()
        AND s.status = 'in_progress'
        AND c.monitoring_consented = true
    )
  );

DROP POLICY IF EXISTS "interview_feedback_select" ON public.interview_feedback;
CREATE POLICY "interview_feedback_select" ON public.interview_feedback
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.interview_sessions s
      WHERE s.id = interview_feedback.session_id
        AND (
          (s.student_id = auth.uid() AND interview_feedback.share_with_student = true)
          OR s.primary_interviewer_id = auth.uid()
          OR public.has_company_role(s.company_id, ARRAY['company_owner', 'hiring_manager']::public.company_role[])
        )
    )
  );

DROP POLICY IF EXISTS "interview_feedback_write_interviewer" ON public.interview_feedback;
CREATE POLICY "interview_feedback_write_interviewer" ON public.interview_feedback
  FOR ALL TO authenticated
  USING (
    interviewer_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.interview_sessions s
      WHERE s.id = interview_feedback.session_id
        AND (
          s.primary_interviewer_id = auth.uid()
          OR public.has_company_role(s.company_id, ARRAY['company_owner', 'hiring_manager']::public.company_role[])
        )
    )
  )
  WITH CHECK (
    interviewer_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.interview_sessions s
      WHERE s.id = interview_feedback.session_id
        AND (
          s.primary_interviewer_id = auth.uid()
          OR public.has_company_role(s.company_id, ARRAY['company_owner', 'hiring_manager']::public.company_role[])
        )
    )
  );

-- ----------------------------------------------------------------------------
-- Notifications & Audit Logs
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "notifications_owner" ON public.notifications;
CREATE POLICY "notifications_owner" ON public.notifications
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_update_read" ON public.notifications;
CREATE POLICY "notifications_update_read" ON public.notifications
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "audit_logs_select" ON public.audit_logs;
CREATE POLICY "audit_logs_select" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (
    actor_id = auth.uid()
    OR (company_id IS NOT NULL AND public.has_company_role(company_id, ARRAY['company_owner']::public.company_role[]))
  );
