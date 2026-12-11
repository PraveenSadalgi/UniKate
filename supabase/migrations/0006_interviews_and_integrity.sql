-- ============================================================================
-- Migration 0006: Interview Scheduling, Live Queues & Integrity Monitoring
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.interview_panels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  job_id uuid REFERENCES public.jobs(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  default_duration_minutes integer NOT NULL DEFAULT 30 CHECK (default_duration_minutes >= 10 AND default_duration_minutes <= 240),
  instructions text,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.panel_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  panel_id uuid NOT NULL REFERENCES public.interview_panels(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_in_panel text NOT NULL DEFAULT 'interviewer' CHECK (role_in_panel IN ('lead', 'interviewer', 'observer')),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (panel_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.interview_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  application_id uuid NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  panel_id uuid REFERENCES public.interview_panels(id) ON DELETE SET NULL,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  primary_interviewer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  scheduled_start timestamptz NOT NULL,
  scheduled_end timestamptz NOT NULL,
  duration_minutes integer NOT NULL CHECK (duration_minutes >= 10 AND duration_minutes <= 240),
  status public.interview_status NOT NULL DEFAULT 'scheduled',
  queue_position integer CHECK (queue_position IS NULL OR queue_position >= 1),
  instructions text,
  room_code text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(12), 'hex'),
  checked_in_at timestamptz,
  admitted_at timestamptz,
  started_at timestamptz,
  ended_at timestamptz,
  reschedule_reason text,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CHECK (scheduled_end > scheduled_start)
);

-- Prevent double-booking the same interviewer for active sessions
DO $$ BEGIN
  ALTER TABLE public.interview_sessions
    ADD CONSTRAINT no_interviewer_time_overlap
    EXCLUDE USING gist (
      primary_interviewer_id WITH =,
      tstzrange(scheduled_start, scheduled_end, '[)') WITH &&
    )
    WHERE (status NOT IN ('cancelled', 'completed', 'no_show', 'rescheduled'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Prevent double-booking the same student for active sessions
DO $$ BEGIN
  ALTER TABLE public.interview_sessions
    ADD CONSTRAINT no_student_time_overlap
    EXCLUDE USING gist (
      student_id WITH =,
      tstzrange(scheduled_start, scheduled_end, '[)') WITH &&
    )
    WHERE (status NOT IN ('cancelled', 'completed', 'no_show', 'rescheduled'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.interview_consent_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.interview_sessions(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  monitoring_consented boolean NOT NULL,
  accommodation_requested boolean NOT NULL DEFAULT false,
  accommodation_notes text,
  consented_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (session_id, student_id)
);

-- Responsible integrity monitoring log ("Flag, not reject" - Section 13)
-- Stores timestamped observable event metadata only; never stores recordings,
-- biometric identifiers, emotion scores, or cheating probabilities.
CREATE TABLE IF NOT EXISTS public.integrity_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.interview_sessions(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_type public.integrity_event_type NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  duration_seconds integer CHECK (duration_seconds IS NULL OR duration_seconds >= 0),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS public.interview_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL UNIQUE REFERENCES public.interview_sessions(id) ON DELETE CASCADE,
  interviewer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  technical_score integer CHECK (technical_score IS NULL OR (technical_score >= 1 AND technical_score <= 5)),
  communication_score integer CHECK (communication_score IS NULL OR (communication_score >= 1 AND communication_score <= 5)),
  problem_solving_score integer CHECK (problem_solving_score IS NULL OR (problem_solving_score >= 1 AND problem_solving_score <= 5)),
  strengths text,
  areas_for_improvement text,
  internal_remarks text,
  recommendation public.recommendation_decision NOT NULL,
  share_with_student boolean NOT NULL DEFAULT false,
  student_visible_feedback text,
  suggested_learning_topics text[] NOT NULL DEFAULT '{}',
  submitted_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_interview_sessions_company_status ON public.interview_sessions(company_id, status, scheduled_start);
CREATE INDEX IF NOT EXISTS idx_interview_sessions_student ON public.interview_sessions(student_id, scheduled_start DESC);
CREATE INDEX IF NOT EXISTS idx_interview_sessions_interviewer ON public.interview_sessions(primary_interviewer_id, scheduled_start);
CREATE INDEX IF NOT EXISTS idx_integrity_events_session ON public.integrity_events(session_id, occurred_at ASC);

DROP TRIGGER IF EXISTS trg_interview_panels_updated_at ON public.interview_panels;
CREATE TRIGGER trg_interview_panels_updated_at BEFORE UPDATE ON public.interview_panels
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_interview_sessions_updated_at ON public.interview_sessions;
CREATE TRIGGER trg_interview_sessions_updated_at BEFORE UPDATE ON public.interview_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_interview_feedback_updated_at ON public.interview_feedback;
CREATE TRIGGER trg_interview_feedback_updated_at BEFORE UPDATE ON public.interview_feedback
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
