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
