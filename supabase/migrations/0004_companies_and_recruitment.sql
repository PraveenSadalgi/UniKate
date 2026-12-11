-- ============================================================================
-- Migration 0004: Companies, Team Members, Jobs & Applicant Tracking
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  logo_url text,
  website text,
  industry text,
  description text,
  company_size text,
  headquarters text,
  contact_email text,
  contact_phone text,
  is_verified boolean NOT NULL DEFAULT false,
  verification_status text NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'pending', 'verified', 'rejected')),
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.company_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role public.company_role NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  invited_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  joined_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (company_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.company_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  email text NOT NULL,
  role public.company_role NOT NULL CHECK (role IN ('hiring_manager', 'interviewer')),
  token_hash text NOT NULL UNIQUE,
  status public.invitation_status NOT NULL DEFAULT 'pending',
  invited_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  accepted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  title text NOT NULL,
  description text NOT NULL,
  responsibilities text,
  employment_type public.employment_type NOT NULL DEFAULT 'full_time',
  workplace_type public.workplace_type NOT NULL DEFAULT 'hybrid',
  location text NOT NULL,
  salary_min integer CHECK (salary_min IS NULL OR salary_min >= 0),
  salary_max integer CHECK (salary_max IS NULL OR salary_max >= 0),
  salary_currency text NOT NULL DEFAULT 'INR',
  vacancies integer NOT NULL DEFAULT 1 CHECK (vacancies >= 1),
  min_cgpa numeric(4,2) CHECK (min_cgpa IS NULL OR (min_cgpa >= 0 AND min_cgpa <= 10)),
  min_percentage numeric(5,2) CHECK (min_percentage IS NULL OR (min_percentage >= 0 AND min_percentage <= 100)),
  min_experience_years numeric(4,1) NOT NULL DEFAULT 0 CHECK (min_experience_years >= 0),
  eligible_graduation_years integer[] NOT NULL DEFAULT '{}',
  application_deadline timestamptz,
  campus_drive_info text,
  interview_process_info text,
  status public.job_status NOT NULL DEFAULT 'draft',
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CHECK (salary_max IS NULL OR salary_min IS NULL OR salary_max >= salary_min)
);

-- Optional job-level assignment for hiring managers
CREATE TABLE IF NOT EXISTS public.job_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assigned_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (job_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.job_eligible_courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  degree text NOT NULL,
  specialization text,
  UNIQUE (job_id, degree, specialization)
);

CREATE TABLE IF NOT EXISTS public.job_required_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  skill_name text NOT NULL,
  normalized_name text NOT NULL,
  is_mandatory boolean NOT NULL DEFAULT true,
  weight numeric(4,2) NOT NULL DEFAULT 1.0 CHECK (weight > 0),
  UNIQUE (job_id, normalized_name)
);

CREATE TABLE IF NOT EXISTS public.saved_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (student_id, job_id)
);

CREATE TABLE IF NOT EXISTS public.applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resume_document_id uuid REFERENCES public.documents(id) ON DELETE SET NULL,
  cover_letter text,
  status public.application_status NOT NULL DEFAULT 'applied',
  internal_remarks text,
  submitted_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (job_id, student_id)
);

CREATE TABLE IF NOT EXISTS public.application_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  from_status public.application_status,
  to_status public.application_status NOT NULL,
  changed_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  note text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.job_compatibility_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_eligible boolean NOT NULL,
  eligibility_failures jsonb NOT NULL DEFAULT '[]'::jsonb,
  total_score numeric(5,2) NOT NULL CHECK (total_score >= 0 AND total_score <= 100),
  technical_skill_score numeric(5,2) NOT NULL DEFAULT 0,
  education_score numeric(5,2) NOT NULL DEFAULT 0,
  project_resume_score numeric(5,2) NOT NULL DEFAULT 0,
  certification_score numeric(5,2) NOT NULL DEFAULT 0,
  career_interest_score numeric(5,2) NOT NULL DEFAULT 0,
  matched_skills text[] NOT NULL DEFAULT '{}',
  missing_skills text[] NOT NULL DEFAULT '{}',
  explanation jsonb NOT NULL DEFAULT '{}'::jsonb,
  computed_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (job_id, student_id)
);

-- Wire deferred FKs from 0003
DO $$ BEGIN
  ALTER TABLE public.document_sharing_requests
    ADD CONSTRAINT fk_doc_req_company FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.document_sharing_requests
    ADD CONSTRAINT fk_doc_req_application FOREIGN KEY (application_id) REFERENCES public.applications(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.document_permissions
    ADD CONSTRAINT fk_doc_perm_company FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.document_permissions
    ADD CONSTRAINT fk_doc_perm_application FOREIGN KEY (application_id) REFERENCES public.applications(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE public.document_access_logs
    ADD CONSTRAINT fk_doc_log_company FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS idx_company_members_user ON public.company_members(user_id) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_jobs_company_status ON public.jobs(company_id, status);
CREATE INDEX IF NOT EXISTS idx_jobs_published ON public.jobs(status, application_deadline) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_applications_job_status ON public.applications(job_id, status);
CREATE INDEX IF NOT EXISTS idx_applications_student ON public.applications(student_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_job_compat_student_score ON public.job_compatibility_results(student_id, total_score DESC);

DROP TRIGGER IF EXISTS trg_companies_updated_at ON public.companies;
CREATE TRIGGER trg_companies_updated_at BEFORE UPDATE ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_company_members_updated_at ON public.company_members;
CREATE TRIGGER trg_company_members_updated_at BEFORE UPDATE ON public.company_members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_company_invitations_updated_at ON public.company_invitations;
CREATE TRIGGER trg_company_invitations_updated_at BEFORE UPDATE ON public.company_invitations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_jobs_updated_at ON public.jobs;
CREATE TRIGGER trg_jobs_updated_at BEFORE UPDATE ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_applications_updated_at ON public.applications;
CREATE TRIGGER trg_applications_updated_at BEFORE UPDATE ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
