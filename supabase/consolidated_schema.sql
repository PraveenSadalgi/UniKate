-- ============================================================================
-- UniKate — Consolidated Supabase PostgreSQL Setup Script
-- Generated from ordered files in supabase/migrations/.
-- Run this script in a fresh Supabase SQL Editor or execute migrations in order.
-- ============================================================================

-- >>> BEGIN MIGRATION: 0001_extensions_and_enums.sql
-- ============================================================================
-- Migration 0001: Extensions & Custom Enumerated Types
-- UniKate Database Architecture (Phase 2)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Portal-level user account role
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('student', 'recruiter');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Company workspace subroles within the Recruiter Portal
DO $$ BEGIN
  CREATE TYPE public.company_role AS ENUM ('company_owner', 'hiring_manager', 'interviewer');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Academic & professional document vault categories (Section 8.5)
DO $$ BEGIN
  CREATE TYPE public.document_category AS ENUM (
    'tenth_marksheet',
    'twelfth_marksheet',
    'diploma_certificate',
    'semester_marksheet',
    'degree_certificate',
    'internship_certificate',
    'course_completion_certificate',
    'hackathon_certificate',
    'achievement_certificate',
    'resume',
    'project_report',
    'recommendation_letter',
    'other'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Document status (MVP focuses on storage & review, never fake verification)
DO $$ BEGIN
  CREATE TYPE public.document_status AS ENUM ('uploaded', 'under_review', 'archived');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Consent-based document access request lifecycle (Section 8.6)
DO $$ BEGIN
  CREATE TYPE public.document_request_status AS ENUM (
    'pending',
    'approved',
    'rejected',
    'revoked',
    'expired'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Recruiter job posting status (Section 10.5)
DO $$ BEGIN
  CREATE TYPE public.job_status AS ENUM ('draft', 'published', 'paused', 'closed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.employment_type AS ENUM (
    'full_time',
    'internship',
    'part_time',
    'contract'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.workplace_type AS ENUM ('on_site', 'hybrid', 'remote');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Application lifecycle statuses (Section 8.12)
DO $$ BEGIN
  CREATE TYPE public.application_status AS ENUM (
    'applied',
    'under_review',
    'shortlisted',
    'interview_scheduled',
    'interviewing',
    'selected',
    'rejected',
    'withdrawn'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- AI Video Generation pipeline stages (Section 9.7)
DO $$ BEGIN
  CREATE TYPE public.learning_stage AS ENUM (
    'queued',
    'extracting_content',
    'generating_script',
    'creating_storyboard',
    'generating_narration',
    'rendering_slides',
    'composing_video',
    'uploading_video',
    'completed',
    'failed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Live interview queue & session statuses (Section 11)
DO $$ BEGIN
  CREATE TYPE public.interview_status AS ENUM (
    'scheduled',
    'checked_in',
    'waiting',
    'up_next',
    'in_progress',
    'completed',
    'no_show',
    'cancelled',
    'rescheduled'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Responsible interview integrity observable events ("Flag, not reject" - Section 13)
DO $$ BEGIN
  CREATE TYPE public.integrity_event_type AS ENUM (
    'multiple_faces',
    'face_not_visible',
    'page_hidden',
    'camera_interrupted',
    'microphone_interrupted',
    'network_disconnected'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.recommendation_decision AS ENUM (
    'strong_hire',
    'hire',
    'hold',
    'no_hire'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.invitation_status AS ENUM (
    'pending',
    'accepted',
    'declined',
    'expired',
    'revoked'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.notification_type AS ENUM (
    'application_update',
    'shortlisted',
    'document_access_request',
    'document_access_decision',
    'interview_scheduled',
    'interview_rescheduled',
    'interview_queue_update',
    'interview_result',
    'video_generation_completed',
    'video_generation_failed',
    'company_invitation',
    'system'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;
-- <<< END MIGRATION: 0001_extensions_and_enums.sql

-- >>> BEGIN MIGRATION: 0002_profiles_and_students.sql
-- ============================================================================
-- Migration 0002: Profiles & Student Academic / Career Portfolio Entities
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL DEFAULT '',
  role public.app_role NOT NULL DEFAULT 'student',
  avatar_url text,
  phone text,
  onboarding_completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.student_profiles (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  headline text,
  bio text,
  institution text,
  university text,
  degree text,
  specialization text,
  current_semester integer CHECK (current_semester IS NULL OR (current_semester >= 1 AND current_semester <= 16)),
  graduation_year integer CHECK (graduation_year IS NULL OR (graduation_year >= 1990 AND graduation_year <= 2100)),
  cgpa numeric(4,2) CHECK (cgpa IS NULL OR (cgpa >= 0 AND cgpa <= 10)),
  percentage numeric(5,2) CHECK (percentage IS NULL OR (percentage >= 0 AND percentage <= 100)),
  github_url text,
  linkedin_url text,
  portfolio_url text,
  career_interests text[] NOT NULL DEFAULT '{}',
  preferred_roles text[] NOT NULL DEFAULT '{}',
  preferred_locations text[] NOT NULL DEFAULT '{}',
  soft_skills text[] NOT NULL DEFAULT '{}',
  passport_public boolean NOT NULL DEFAULT false,
  passport_slug text UNIQUE,
  passport_visible_sections jsonb NOT NULL DEFAULT '{"education":true,"skills":true,"projects":true,"certifications":true,"achievements":true,"internships":true}'::jsonb,
  profile_completion_score integer NOT NULL DEFAULT 0 CHECK (profile_completion_score >= 0 AND profile_completion_score <= 100),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.education_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  level text NOT NULL, -- e.g., 10th, 12th, diploma, bachelors, masters
  institution text NOT NULL,
  board_or_university text,
  degree text,
  specialization text,
  start_year integer,
  end_year integer,
  score_value numeric(6,2),
  score_scale text, -- e.g., CGPA, Percentage
  is_current boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.student_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_name text NOT NULL,
  normalized_name text NOT NULL,
  category text NOT NULL DEFAULT 'technical', -- technical | soft | tool | domain
  proficiency_level text NOT NULL DEFAULT 'intermediate', -- beginner | intermediate | advanced
  source text NOT NULL DEFAULT 'manual', -- manual | ai_extracted | quiz_evidence
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (student_id, normalized_name)
);

CREATE TABLE IF NOT EXISTS public.certifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  issuing_organization text NOT NULL,
  issue_date date,
  expiry_date date,
  credential_id text,
  credential_url text,
  skills_covered text[] NOT NULL DEFAULT '{}',
  document_id uuid, -- optional link added via FK after documents table exists
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.internships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_name text NOT NULL,
  role_title text NOT NULL,
  start_date date NOT NULL,
  end_date date,
  is_current boolean NOT NULL DEFAULT false,
  description text,
  skills_used text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  summary text NOT NULL,
  tech_stack text[] NOT NULL DEFAULT '{}',
  repository_url text,
  live_url text,
  start_date date,
  end_date date,
  highlights text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  category text NOT NULL DEFAULT 'hackathon', -- hackathon | competition | award | publication | leadership
  issuer text,
  achieved_at date,
  description text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_student_profiles_grad_year ON public.student_profiles(graduation_year);
CREATE INDEX IF NOT EXISTS idx_education_records_student ON public.education_records(student_id);
CREATE INDEX IF NOT EXISTS idx_student_skills_student ON public.student_skills(student_id);
CREATE INDEX IF NOT EXISTS idx_student_skills_norm ON public.student_skills(normalized_name);
CREATE INDEX IF NOT EXISTS idx_certifications_student ON public.certifications(student_id);
CREATE INDEX IF NOT EXISTS idx_internships_student ON public.internships(student_id);
CREATE INDEX IF NOT EXISTS idx_projects_student ON public.projects(student_id);
CREATE INDEX IF NOT EXISTS idx_achievements_student ON public.achievements(student_id);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_student_profiles_updated_at ON public.student_profiles;
CREATE TRIGGER trg_student_profiles_updated_at BEFORE UPDATE ON public.student_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_education_records_updated_at ON public.education_records;
CREATE TRIGGER trg_education_records_updated_at BEFORE UPDATE ON public.education_records
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_student_skills_updated_at ON public.student_skills;
CREATE TRIGGER trg_student_skills_updated_at BEFORE UPDATE ON public.student_skills
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_certifications_updated_at ON public.certifications;
CREATE TRIGGER trg_certifications_updated_at BEFORE UPDATE ON public.certifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_internships_updated_at ON public.internships;
CREATE TRIGGER trg_internships_updated_at BEFORE UPDATE ON public.internships
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_projects_updated_at ON public.projects;
CREATE TRIGGER trg_projects_updated_at BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_achievements_updated_at ON public.achievements;
CREATE TRIGGER trg_achievements_updated_at BEFORE UPDATE ON public.achievements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Automatically provision a profile row on auth.users signup.
-- Only permits initial portal role ('student' or 'recruiter'); never escalates privileges.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role text;
  resolved_role public.app_role;
BEGIN
  requested_role := COALESCE(NEW.raw_user_meta_data->>'role', 'student');
  IF requested_role = 'recruiter' THEN
    resolved_role := 'recruiter';
  ELSE
    resolved_role := 'student';
  END IF;

  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    resolved_role
  )
  ON CONFLICT (id) DO NOTHING;

  IF resolved_role = 'student' THEN
    INSERT INTO public.student_profiles (user_id)
    VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
-- <<< END MIGRATION: 0002_profiles_and_students.sql

-- >>> BEGIN MIGRATION: 0003_academic_vault_and_sharing.sql
-- ============================================================================
-- Migration 0003: Academic Document Vault & Consent-Based Sharing
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  category public.document_category NOT NULL,
  status public.document_status NOT NULL DEFAULT 'uploaded',
  storage_bucket text NOT NULL CHECK (storage_bucket IN ('academic-documents', 'resumes')),
  storage_path text NOT NULL UNIQUE,
  file_name text NOT NULL,
  mime_type text NOT NULL,
  file_size_bytes bigint NOT NULL CHECK (file_size_bytes > 0 AND file_size_bytes <= 26214400), -- max 25 MB
  ai_extraction_consent boolean NOT NULL DEFAULT false,
  ai_extracted_data jsonb,
  ai_extracted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- Link optional supporting document on certifications
DO $$ BEGIN
  ALTER TABLE public.certifications
    ADD CONSTRAINT fk_certifications_document
    FOREIGN KEY (document_id) REFERENCES public.documents(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.document_sharing_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_id uuid NOT NULL, -- FK added after companies table is created in 0004
  requested_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  application_id uuid, -- optional link to job application
  document_id uuid REFERENCES public.documents(id) ON DELETE CASCADE,
  requested_category public.document_category,
  purpose text NOT NULL,
  status public.document_request_status NOT NULL DEFAULT 'pending',
  requested_expires_at timestamptz,
  responded_at timestamptz,
  response_note text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CHECK (document_id IS NOT NULL OR requested_category IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS public.document_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_id uuid NOT NULL, -- FK added in 0004
  application_id uuid, -- FK added in 0004
  request_id uuid REFERENCES public.document_sharing_requests(id) ON DELETE SET NULL,
  granted_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  granted_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  expires_at timestamptz,
  revoked_at timestamptz,
  revoked_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.document_access_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  accessor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_id uuid,
  permission_id uuid REFERENCES public.document_permissions(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (action IN ('preview', 'download', 'signed_url_issued', 'ai_extract')),
  accessed_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_documents_student_category ON public.documents(student_id, category);
CREATE INDEX IF NOT EXISTS idx_doc_requests_student_status ON public.document_sharing_requests(student_id, status);
CREATE INDEX IF NOT EXISTS idx_doc_requests_company ON public.document_sharing_requests(company_id);
CREATE INDEX IF NOT EXISTS idx_doc_permissions_lookup ON public.document_permissions(document_id, company_id) WHERE revoked_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_doc_access_logs_document ON public.document_access_logs(document_id, accessed_at DESC);

DROP TRIGGER IF EXISTS trg_documents_updated_at ON public.documents;
CREATE TRIGGER trg_documents_updated_at BEFORE UPDATE ON public.documents
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_document_sharing_requests_updated_at ON public.document_sharing_requests;
CREATE TRIGGER trg_document_sharing_requests_updated_at BEFORE UPDATE ON public.document_sharing_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
-- <<< END MIGRATION: 0003_academic_vault_and_sharing.sql

-- >>> BEGIN MIGRATION: 0004_companies_and_recruitment.sql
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
-- <<< END MIGRATION: 0004_companies_and_recruitment.sql

-- >>> BEGIN MIGRATION: 0005_ai_learning_and_quizzes.sql
-- ============================================================================
-- Migration 0005: AI Educational Video Generation & Quiz Engine
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.learning_generation_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  source_type text NOT NULL CHECK (source_type IN ('pdf', 'topic')),
  topic_prompt text NOT NULL,
  source_document_id uuid REFERENCES public.documents(id) ON DELETE SET NULL,
  source_storage_bucket text CHECK (source_storage_bucket IS NULL OR source_storage_bucket = 'learning-inputs'),
  source_storage_path text,
  explanation_level text NOT NULL DEFAULT 'intermediate' CHECK (explanation_level IN ('beginner', 'intermediate', 'advanced')),
  language text NOT NULL DEFAULT 'en',
  target_duration_seconds integer NOT NULL DEFAULT 180 CHECK (target_duration_seconds >= 60 AND target_duration_seconds <= 600),
  voice_id text NOT NULL DEFAULT 'en-US-AriaNeural',
  linked_skill text,
  linked_job_id uuid REFERENCES public.jobs(id) ON DELETE SET NULL,
  status public.learning_stage NOT NULL DEFAULT 'queued',
  progress_percent integer NOT NULL DEFAULT 0 CHECK (progress_percent >= 0 AND progress_percent <= 100),
  current_stage_message text,
  error_message text,
  retry_count integer NOT NULL DEFAULT 0 CHECK (retry_count >= 0),
  claimed_by text,
  claimed_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.generated_videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL UNIQUE REFERENCES public.learning_generation_requests(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  topic text NOT NULL,
  summary text,
  learning_objectives text[] NOT NULL DEFAULT '{}',
  key_concepts text[] NOT NULL DEFAULT '{}',
  storyboard_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  duration_seconds integer NOT NULL CHECK (duration_seconds > 0),
  video_bucket text NOT NULL DEFAULT 'learning-videos' CHECK (video_bucket = 'learning-videos'),
  video_path text NOT NULL UNIQUE,
  thumbnail_bucket text DEFAULT 'learning-thumbnails' CHECK (thumbnail_bucket IS NULL OR thumbnail_bucket = 'learning-thumbnails'),
  thumbnail_path text,
  subtitle_bucket text DEFAULT 'learning-subtitles' CHECK (subtitle_bucket IS NULL OR subtitle_bucket = 'learning-subtitles'),
  subtitle_path text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.quizzes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id uuid NOT NULL UNIQUE REFERENCES public.generated_videos(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  question_count integer NOT NULL CHECK (question_count >= 1),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.quiz_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  question_order integer NOT NULL CHECK (question_order >= 1),
  prompt text NOT NULL,
  options jsonb NOT NULL CHECK (jsonb_typeof(options) = 'array' AND jsonb_array_length(options) = 4),
  UNIQUE (quiz_id, question_order)
);

-- Answer key & explanations stored in a separate server/worker-only table.
-- RLS blocks client SELECTs so answers cannot leak prior to attempt submission.
CREATE TABLE IF NOT EXISTS public.quiz_question_answers (
  question_id uuid PRIMARY KEY REFERENCES public.quiz_questions(id) ON DELETE CASCADE,
  correct_option_index integer NOT NULL CHECK (correct_option_index >= 0 AND correct_option_index <= 3),
  explanation text NOT NULL
);

CREATE TABLE IF NOT EXISTS public.quiz_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  score_percent numeric(5,2) NOT NULL CHECK (score_percent >= 0 AND score_percent <= 100),
  correct_count integer NOT NULL CHECK (correct_count >= 0),
  total_questions integer NOT NULL CHECK (total_questions >= 1),
  submitted_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.quiz_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id uuid NOT NULL REFERENCES public.quiz_attempts(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES public.quiz_questions(id) ON DELETE CASCADE,
  selected_option_index integer NOT NULL CHECK (selected_option_index >= 0 AND selected_option_index <= 3),
  is_correct boolean NOT NULL,
  UNIQUE (attempt_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_learning_req_student_status ON public.learning_generation_requests(student_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_learning_req_queue ON public.learning_generation_requests(status, created_at ASC) WHERE status = 'queued';
CREATE INDEX IF NOT EXISTS idx_generated_videos_student ON public.generated_videos(student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_student ON public.quiz_attempts(student_id, quiz_id, submitted_at DESC);

DROP TRIGGER IF EXISTS trg_learning_requests_updated_at ON public.learning_generation_requests;
CREATE TRIGGER trg_learning_requests_updated_at BEFORE UPDATE ON public.learning_generation_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_generated_videos_updated_at ON public.generated_videos;
CREATE TRIGGER trg_generated_videos_updated_at BEFORE UPDATE ON public.generated_videos
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
-- <<< END MIGRATION: 0005_ai_learning_and_quizzes.sql

-- >>> BEGIN MIGRATION: 0006_interviews_and_integrity.sql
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
-- <<< END MIGRATION: 0006_interviews_and_integrity.sql

-- >>> BEGIN MIGRATION: 0007_notifications_and_audit.sql
-- ============================================================================
-- Migration 0007: Notifications, Security Audit Logs & Realtime Publication
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type public.notification_type NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  action_url text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_read boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id uuid,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications(user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON public.audit_logs(actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_company ON public.audit_logs(company_id, created_at DESC);

-- Enable Supabase Realtime on tables requiring live UI updates (if publication exists)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
    EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.interview_sessions;
    EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.learning_generation_requests;
    EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.document_sharing_requests;
    EXCEPTION WHEN duplicate_object THEN NULL; END;
  END IF;
END $$;
-- <<< END MIGRATION: 0007_notifications_and_audit.sql

-- >>> BEGIN MIGRATION: 0008_storage_buckets_and_policies.sql
-- ============================================================================
-- Migration 0008: Supabase Storage Buckets & Object Security Policies
-- ============================================================================

-- Private buckets (never publicly accessible)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('academic-documents', 'academic-documents', false, 26214400, ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']),
  ('resumes', 'resumes', false, 15728640, ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('learning-inputs', 'learning-inputs', false, 31457280, ARRAY['application/pdf']),
  ('learning-videos', 'learning-videos', false, 262144000, ARRAY['video/mp4']),
  ('learning-thumbnails', 'learning-thumbnails', false, 5242880, ARRAY['image/png', 'image/jpeg', 'image/webp']),
  ('learning-subtitles', 'learning-subtitles', false, 2097152, ARRAY['text/vtt', 'application/x-subrip', 'text/plain'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public-read asset buckets (profile avatars and company logos only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('profile-images', 'profile-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('company-logos', 'company-logos', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Helper expression convention:
-- User-scoped buckets store objects at: <user_uuid>/<resource_id>/<filename>
-- Company-logo bucket stores objects at: <company_uuid>/<filename>

-- Private student vault & learning buckets: owner-only direct access;
-- recruiters receive short-lived signed URLs via authorized server endpoints.
-- Wrapped in an insufficient_privilege handler so hosted Supabase SQL Editor
-- projects where supabase_storage_admin owns storage.objects still continue
-- through migrations 0009-0011 without aborting.
DO $storage_policies$
BEGIN
  DROP POLICY IF EXISTS "private_student_objects_select" ON storage.objects;
  CREATE POLICY "private_student_objects_select" ON storage.objects
    FOR SELECT TO authenticated
    USING (
      bucket_id IN (
        'academic-documents',
        'resumes',
        'learning-inputs',
        'learning-videos',
        'learning-thumbnails',
        'learning-subtitles'
      )
      AND (storage.foldername(name))[1] = auth.uid()::text
    );

  DROP POLICY IF EXISTS "private_student_objects_insert" ON storage.objects;
  CREATE POLICY "private_student_objects_insert" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (
      bucket_id IN ('academic-documents', 'resumes', 'learning-inputs')
      AND (storage.foldername(name))[1] = auth.uid()::text
    );

  DROP POLICY IF EXISTS "private_student_objects_update" ON storage.objects;
  CREATE POLICY "private_student_objects_update" ON storage.objects
    FOR UPDATE TO authenticated
    USING (
      bucket_id IN ('academic-documents', 'resumes', 'learning-inputs')
      AND (storage.foldername(name))[1] = auth.uid()::text
    )
    WITH CHECK (
      bucket_id IN ('academic-documents', 'resumes', 'learning-inputs')
      AND (storage.foldername(name))[1] = auth.uid()::text
    );

  DROP POLICY IF EXISTS "private_student_objects_delete" ON storage.objects;
  CREATE POLICY "private_student_objects_delete" ON storage.objects
    FOR DELETE TO authenticated
    USING (
      bucket_id IN (
        'academic-documents',
        'resumes',
        'learning-inputs',
        'learning-videos',
        'learning-thumbnails',
        'learning-subtitles'
      )
      AND (storage.foldername(name))[1] = auth.uid()::text
    );

  -- Profile images: public read, owner write
  DROP POLICY IF EXISTS "profile_images_public_read" ON storage.objects;
  CREATE POLICY "profile_images_public_read" ON storage.objects
    FOR SELECT TO public
    USING (bucket_id = 'profile-images');

  DROP POLICY IF EXISTS "profile_images_owner_write" ON storage.objects;
  CREATE POLICY "profile_images_owner_write" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (
      bucket_id = 'profile-images'
      AND (storage.foldername(name))[1] = auth.uid()::text
    );

  DROP POLICY IF EXISTS "profile_images_owner_update" ON storage.objects;
  CREATE POLICY "profile_images_owner_update" ON storage.objects
    FOR UPDATE TO authenticated
    USING (
      bucket_id = 'profile-images'
      AND (storage.foldername(name))[1] = auth.uid()::text
    );

  DROP POLICY IF EXISTS "profile_images_owner_delete" ON storage.objects;
  CREATE POLICY "profile_images_owner_delete" ON storage.objects
    FOR DELETE TO authenticated
    USING (
      bucket_id = 'profile-images'
      AND (storage.foldername(name))[1] = auth.uid()::text
    );

  -- Company logos: public read, authorized company owner/hiring manager write
  DROP POLICY IF EXISTS "company_logos_public_read" ON storage.objects;
  CREATE POLICY "company_logos_public_read" ON storage.objects
    FOR SELECT TO public
    USING (bucket_id = 'company-logos');

  DROP POLICY IF EXISTS "company_logos_member_write" ON storage.objects;
  CREATE POLICY "company_logos_member_write" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (
      bucket_id = 'company-logos'
      AND EXISTS (
        SELECT 1 FROM public.company_members cm
        WHERE cm.company_id::text = (storage.foldername(name))[1]
          AND cm.user_id = auth.uid()
          AND cm.is_active = true
          AND cm.role IN ('company_owner', 'hiring_manager')
      )
    );

  DROP POLICY IF EXISTS "company_logos_member_delete" ON storage.objects;
  CREATE POLICY "company_logos_member_delete" ON storage.objects
    FOR DELETE TO authenticated
    USING (
      bucket_id = 'company-logos'
      AND EXISTS (
        SELECT 1 FROM public.company_members cm
        WHERE cm.company_id::text = (storage.foldername(name))[1]
          AND cm.user_id = auth.uid()
          AND cm.is_active = true
          AND cm.role IN ('company_owner', 'hiring_manager')
      )
    );
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'Skipping storage.objects policy setup: current SQL role is not owner of storage.objects. Configure Storage policies in Supabase Dashboard if needed.';
END
$storage_policies$;
-- <<< END MIGRATION: 0008_storage_buckets_and_policies.sql

-- >>> BEGIN MIGRATION: 0009_rls_helpers_triggers_and_rpcs.sql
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
-- <<< END MIGRATION: 0009_rls_helpers_triggers_and_rpcs.sql

-- >>> BEGIN MIGRATION: 0010_enable_rls_and_policies.sql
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
-- <<< END MIGRATION: 0010_enable_rls_and_policies.sql

-- >>> BEGIN MIGRATION: 0011_grants_and_permissions.sql
-- ============================================================================
-- Migration 0011: PostgreSQL Schema, Table, Sequence & Function Grants
-- Ensures `authenticated` and `service_role` have base PostgreSQL privileges
-- while Row Level Security (0010) enforces per-row authorization.
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;

-- Defense-in-depth: keep quiz answer keys strictly inaccessible to clients
REVOKE ALL ON TABLE public.quiz_question_answers FROM anon, authenticated;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON TABLES TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT EXECUTE ON FUNCTIONS TO authenticated, service_role;
-- <<< END MIGRATION: 0011_grants_and_permissions.sql
