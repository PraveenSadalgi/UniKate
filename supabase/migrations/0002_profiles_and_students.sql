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
