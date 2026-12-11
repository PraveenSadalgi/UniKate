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
