-- ============================================================================
-- Migration 0009: RLS Helper Functions, Security Triggers & Transactional RPCs
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. SECURITY DEFINER Authorization Helpers (search_path locked to public)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_company_member(p_company_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.company_members cm
    WHERE cm.company_id = p_company_id
      AND cm.user_id = auth.uid()
      AND cm.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.has_company_role(
  p_company_id uuid,
  p_roles public.company_role[]
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.company_members cm
    WHERE cm.company_id = p_company_id
      AND cm.user_id = auth.uid()
      AND cm.is_active = true
      AND cm.role = ANY(p_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.can_manage_job(p_job_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.jobs j
    JOIN public.company_members cm
      ON cm.company_id = j.company_id
     AND cm.user_id = auth.uid()
     AND cm.is_active = true
    WHERE j.id = p_job_id
      AND (
        cm.role = 'company_owner'
        OR (
          cm.role = 'hiring_manager'
          AND (
            NOT EXISTS (SELECT 1 FROM public.job_assignments ja WHERE ja.job_id = j.id)
            OR EXISTS (SELECT 1 FROM public.job_assignments ja WHERE ja.job_id = j.id AND ja.user_id = auth.uid())
          )
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.can_company_view_student(p_student_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.applications a
    JOIN public.jobs j ON j.id = a.job_id
    JOIN public.company_members cm
      ON cm.company_id = j.company_id
     AND cm.user_id = auth.uid()
     AND cm.is_active = true
    WHERE a.student_id = p_student_id
  );
$$;

CREATE OR REPLACE FUNCTION public.has_valid_document_permission(p_document_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.document_permissions dp
    JOIN public.company_members cm
      ON cm.company_id = dp.company_id
     AND cm.user_id = auth.uid()
     AND cm.is_active = true
    WHERE dp.document_id = p_document_id
      AND dp.revoked_at IS NULL
      AND (dp.expires_at IS NULL OR dp.expires_at > timezone('utc', now()))
      AND cm.role IN ('company_owner', 'hiring_manager')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_interview_participant(p_session_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.interview_sessions s
    WHERE s.id = p_session_id
      AND (
        s.student_id = auth.uid()
        OR s.primary_interviewer_id = auth.uid()
        OR EXISTS (
          SELECT 1
          FROM public.panel_members pm
          WHERE pm.panel_id = s.panel_id
            AND pm.user_id = auth.uid()
        )
        OR public.has_company_role(
          s.company_id,
          ARRAY['company_owner', 'hiring_manager']::public.company_role[]
        )
      )
  );
$$;

-- ----------------------------------------------------------------------------
-- 2. Privileged Field Protection Triggers
-- ----------------------------------------------------------------------------

-- Prevent authenticated users from escalating their own portal role
CREATE OR REPLACE FUNCTION public.protect_profile_privileged_fields()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF auth.role() = 'authenticated' AND NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'Modifying account role directly is not permitted.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_role ON public.profiles;
CREATE TRIGGER trg_protect_profile_role
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_privileged_fields();

-- Prevent clients from forging company verification flags
CREATE OR REPLACE FUNCTION public.protect_company_verification_fields()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF auth.role() = 'authenticated' THEN
    IF TG_OP = 'INSERT' THEN
      NEW.is_verified := false;
      NEW.verification_status := 'unverified';
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.is_verified IS DISTINCT FROM OLD.is_verified
         OR NEW.verification_status IS DISTINCT FROM OLD.verification_status THEN
        RAISE EXCEPTION 'Modifying company verification status is not permitted.';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_company_verification ON public.companies;
CREATE TRIGGER trg_protect_company_verification
  BEFORE INSERT OR UPDATE ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.protect_company_verification_fields();

-- Prevent removing or demoting the last active company_owner
CREATE OR REPLACE FUNCTION public.protect_last_company_owner()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  remaining_owners integer;
BEGIN
  IF (TG_OP = 'DELETE' AND OLD.role = 'company_owner' AND OLD.is_active = true)
     OR (TG_OP = 'UPDATE' AND OLD.role = 'company_owner' AND OLD.is_active = true
         AND (NEW.role <> 'company_owner' OR NEW.is_active = false)) THEN
    SELECT count(*) INTO remaining_owners
    FROM public.company_members
    WHERE company_id = OLD.company_id
      AND role = 'company_owner'
      AND is_active = true
      AND id <> OLD.id;

    IF remaining_owners < 1 THEN
      RAISE EXCEPTION 'Company must retain at least one active company_owner.';
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_last_company_owner ON public.company_members;
CREATE TRIGGER trg_protect_last_company_owner
  BEFORE UPDATE OR DELETE ON public.company_members
  FOR EACH ROW EXECUTE FUNCTION public.protect_last_company_owner();

-- Prevent students from forging application status (e.g., setting 'selected') or editing internal remarks
CREATE OR REPLACE FUNCTION public.protect_application_transitions()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF auth.role() = 'authenticated' THEN
    IF NEW.job_id IS DISTINCT FROM OLD.job_id OR NEW.student_id IS DISTINCT FROM OLD.student_id THEN
      RAISE EXCEPTION 'Cannot reassign application job or student.';
    END IF;

    IF OLD.student_id = auth.uid() AND NOT public.can_manage_job(OLD.job_id) THEN
      IF NEW.internal_remarks IS DISTINCT FROM OLD.internal_remarks THEN
        RAISE EXCEPTION 'Students cannot modify recruiter internal remarks.';
      END IF;
      IF NEW.status IS DISTINCT FROM OLD.status THEN
        IF NEW.status <> 'withdrawn' OR OLD.status IN ('selected', 'rejected', 'withdrawn') THEN
          RAISE EXCEPTION 'Students may only withdraw active applications.';
        END IF;
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_application_transitions ON public.applications;
CREATE TRIGGER trg_protect_application_transitions
  BEFORE UPDATE ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.protect_application_transitions();

-- Restrict notification updates to read-state fields only
CREATE OR REPLACE FUNCTION public.protect_notification_fields()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF auth.role() = 'authenticated' THEN
    IF NEW.user_id IS DISTINCT FROM OLD.user_id
       OR NEW.type IS DISTINCT FROM OLD.type
       OR NEW.title IS DISTINCT FROM OLD.title
       OR NEW.body IS DISTINCT FROM OLD.body
       OR NEW.action_url IS DISTINCT FROM OLD.action_url
       OR NEW.metadata IS DISTINCT FROM OLD.metadata THEN
      RAISE EXCEPTION 'Only notification read status may be updated.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_notification_fields ON public.notifications;
CREATE TRIGGER trg_protect_notification_fields
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.protect_notification_fields();

-- ----------------------------------------------------------------------------
-- 3. Transactional RPCs
-- ----------------------------------------------------------------------------

-- Atomically create a company workspace and assign the creator as company_owner
CREATE OR REPLACE FUNCTION public.create_company_workspace(
  p_name text,
  p_slug text,
  p_industry text DEFAULT NULL,
  p_website text DEFAULT NULL,
  p_description text DEFAULT NULL,
  p_company_size text DEFAULT NULL,
  p_headquarters text DEFAULT NULL,
  p_contact_email text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role public.app_role;
  v_company_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT role INTO v_role FROM public.profiles WHERE id = v_uid;
  IF v_role IS DISTINCT FROM 'recruiter' THEN
    RAISE EXCEPTION 'Only recruiter accounts can create company workspaces.';
  END IF;

  INSERT INTO public.companies (
    name, slug, industry, website, description, company_size, headquarters, contact_email, created_by
  )
  VALUES (
    trim(p_name), lower(trim(p_slug)), p_industry, p_website, p_description, p_company_size, p_headquarters, p_contact_email, v_uid
  )
  RETURNING id INTO v_company_id;

  INSERT INTO public.company_members (company_id, user_id, role, invited_by)
  VALUES (v_company_id, v_uid, 'company_owner', v_uid);

  UPDATE public.profiles
  SET onboarding_completed = true
  WHERE id = v_uid;

  RETURN v_company_id;
END;
$$;

-- Grade and record a student quiz attempt server-side; returns explanations ONLY after grading
CREATE OR REPLACE FUNCTION public.submit_quiz_attempt(
  p_quiz_id uuid,
  p_answers jsonb -- array of { "question_id": uuid, "selected_option_index": 0..3 }
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_quiz_owner uuid;
  v_total integer;
  v_correct integer := 0;
  v_attempt_id uuid;
  v_score numeric(5,2);
  v_item jsonb;
  v_q_id uuid;
  v_sel integer;
  v_ans_idx integer;
  v_is_correct boolean;
  v_results jsonb := '[]'::jsonb;
  v_expl text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT student_id, question_count
  INTO v_quiz_owner, v_total
  FROM public.quizzes
  WHERE id = p_quiz_id;

  IF v_quiz_owner IS NULL THEN
    RAISE EXCEPTION 'Quiz not found.';
  END IF;

  IF v_quiz_owner <> v_uid THEN
    RAISE EXCEPTION 'Not authorized to submit this quiz.';
  END IF;

  IF jsonb_typeof(p_answers) <> 'array' OR jsonb_array_length(p_answers) <> v_total THEN
    RAISE EXCEPTION 'Expected answers for all % questions.', v_total;
  END IF;

  INSERT INTO public.quiz_attempts (quiz_id, student_id, score_percent, correct_count, total_questions)
  VALUES (p_quiz_id, v_uid, 0, 0, v_total)
  RETURNING id INTO v_attempt_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_answers)
  LOOP
    v_q_id := (v_item->>'question_id')::uuid;
    v_sel := (v_item->>'selected_option_index')::integer;

    SELECT qqa.correct_option_index, qqa.explanation
    INTO v_ans_idx, v_expl
    FROM public.quiz_questions qq
    JOIN public.quiz_question_answers qqa ON qqa.question_id = qq.id
    WHERE qq.id = v_q_id AND qq.quiz_id = p_quiz_id;

    IF v_ans_idx IS NULL THEN
      RAISE EXCEPTION 'Invalid question_id % for quiz %.', v_q_id, p_quiz_id;
    END IF;

    v_is_correct := (v_sel = v_ans_idx);
    IF v_is_correct THEN
      v_correct := v_correct + 1;
    END IF;

    INSERT INTO public.quiz_answers (attempt_id, question_id, selected_option_index, is_correct)
    VALUES (v_attempt_id, v_q_id, v_sel, v_is_correct);

    v_results := v_results || jsonb_build_object(
      'question_id', v_q_id,
      'selected_option_index', v_sel,
      'correct_option_index', v_ans_idx,
      'is_correct', v_is_correct,
      'explanation', v_expl
    );
  END LOOP;

  v_score := round((v_correct::numeric / v_total::numeric) * 100.0, 2);

  UPDATE public.quiz_attempts
  SET score_percent = v_score,
      correct_count = v_correct
  WHERE id = v_attempt_id;

  RETURN jsonb_build_object(
    'attempt_id', v_attempt_id,
    'quiz_id', p_quiz_id,
    'score_percent', v_score,
    'correct_count', v_correct,
    'total_questions', v_total,
    'breakdown', v_results
  );
END;
$$;

-- Student checks in to virtual waiting room atomically
CREATE OR REPLACE FUNCTION public.student_check_in_interview(p_session_id uuid)
RETURNS public.interview_sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_session public.interview_sessions;
  v_next_pos integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_session
  FROM public.interview_sessions
  WHERE id = p_session_id
  FOR UPDATE;

  IF v_session.id IS NULL THEN
    RAISE EXCEPTION 'Interview session not found.';
  END IF;

  IF v_session.student_id <> v_uid THEN
    RAISE EXCEPTION 'Not authorized to check in for this interview.';
  END IF;

  IF v_session.status NOT IN ('scheduled', 'rescheduled', 'checked_in', 'waiting', 'up_next') THEN
    RAISE EXCEPTION 'Cannot check in from current status %.', v_session.status;
  END IF;

  IF v_session.status IN ('scheduled', 'rescheduled') THEN
    SELECT COALESCE(MAX(queue_position), 0) + 1
    INTO v_next_pos
    FROM public.interview_sessions
    WHERE company_id = v_session.company_id
      AND COALESCE(panel_id, job_id) = COALESCE(v_session.panel_id, v_session.job_id)
      AND status IN ('checked_in', 'waiting', 'up_next');

    UPDATE public.interview_sessions
    SET status = 'waiting',
        checked_in_at = COALESCE(checked_in_at, timezone('utc', now())),
        queue_position = COALESCE(queue_position, v_next_pos)
    WHERE id = p_session_id
    RETURNING * INTO v_session;
  END IF;

  RETURN v_session;
END;
$$;

-- Authorized recruiter/interviewer admits a waiting candidate atomically
CREATE OR REPLACE FUNCTION public.admit_interview_candidate(p_session_id uuid)
RETURNS public.interview_sessions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_session public.interview_sessions;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_session
  FROM public.interview_sessions
  WHERE id = p_session_id
  FOR UPDATE;

  IF v_session.id IS NULL THEN
    RAISE EXCEPTION 'Interview session not found.';
  END IF;

  IF NOT (
    v_session.primary_interviewer_id = v_uid
    OR public.has_company_role(
      v_session.company_id,
      ARRAY['company_owner', 'hiring_manager']::public.company_role[]
    )
  ) THEN
    RAISE EXCEPTION 'Not authorized to admit candidates for this session.';
  END IF;

  IF v_session.status NOT IN ('scheduled', 'checked_in', 'waiting', 'up_next') THEN
    RAISE EXCEPTION 'Cannot admit candidate from status %.', v_session.status;
  END IF;

  UPDATE public.interview_sessions
  SET status = 'in_progress',
      admitted_at = timezone('utc', now()),
      started_at = COALESCE(started_at, timezone('utc', now()))
  WHERE id = p_session_id
  RETURNING * INTO v_session;

  RETURN v_session;
END;
$$;
