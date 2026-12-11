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
