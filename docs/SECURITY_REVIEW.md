# UniKate — Security Review (Phase 11)

## 1. Scope & Methodology

This review audits authentication, role-based access control (RBAC), database Row Level Security (RLS) & grants, private Storage isolation, AI pipeline safety, HTTP security headers, and responsible interview monitoring across the Next.js App Router application, Supabase PostgreSQL schema, and Python video generation worker.

---

## 2. Authentication & Route Protection

- **Server-Verified Auth (`src/lib/auth/session.ts`):** `getAuthLookup()` and `getAuthContext()` validate sessions via `supabase.auth.getUser()` against Supabase Auth rather than trusting unverified client cookies.
- **Request Boundary (`src/lib/supabase/proxy.ts`):** `updateSessionAndGuardRoutes()` enforces unauthenticated redirects to `/sign-in?next=...` for `/student`, `/recruiter`, `/onboarding`, and `/interview` route prefixes.
- **API Route Authentication (`tests/security-audit.test.ts`):** Automated static regression checks confirm every `src/app/api/**/route.ts` handler invokes `getAuthContext()`.
- **Role Isolation:** Student APIs reject non-`student` accounts; Recruiter APIs verify both `profile.role === "recruiter"` and active `company_members` subroles (`company_owner`, `hiring_manager`, `interviewer`) via `hasActiveCompanyAccess()`.

---

## 3. Database Security, RLS & Grants

- **Row Level Security (`supabase/migrations/0010_enable_rls_and_policies.sql`):** Every `public` table created in `0001`–`0007` has `ENABLE ROW LEVEL SECURITY` verified by `tests/database-schema.test.ts`.
- **Base Schema/Table Grants (`supabase/migrations/0011_grants_and_permissions.sql`):** Grants `USAGE ON SCHEMA public` and `SELECT, INSERT, UPDATE, DELETE` on `public` tables to `authenticated` (`ALL` to `service_role`) while keeping RLS active per row.
- **Quiz Answer Key Isolation:** `public.quiz_question_answers` has zero client `SELECT` RLS policies in `0010` and `REVOKE ALL ON TABLE public.quiz_question_answers FROM anon, authenticated;` in `0011`. Grading executes server-side inside `public.submit_quiz_attempt`.
- **Conflict & Integrity Constraints (`0006`, `0009`):** GiST exclusion constraints (`no_interviewer_time_overlap`, `no_student_time_overlap`) prevent scheduling overlaps; database triggers prevent client tampering with `profiles.role`, `companies.is_verified`, `applications.status`/`internal_remarks`, `notifications` content, and removing the last active `company_owner`.
- **Privileged Client Usage:** `createSupabaseAdminClient()` is strictly server-only (throws if called in a browser runtime) and is only invoked after server-side identity and authorization verification.

---

## 4. Storage, Uploads & Signed URLs

- **Private Buckets (`0008_storage_buckets_and_policies.sql`):** `academic-documents`, `resumes`, `learning-inputs`, `learning-videos`, `learning-thumbnails`, and `learning-subtitles` are configured with `public = false`.
- **Short-Lived Signed URLs:**
  - `POST /api/documents/[id]/signed-url` verifies student ownership or active, unrevoked, unexpired `document_permissions` for the recruiter's company before issuing a `120`-second signed URL and writing a `document_access_logs` entry.
  - `POST /api/learning/videos/[id]/signed-url` verifies video ownership before issuing `300`-second signed URLs.
- **Upload Validation & Stored XSS Prevention:**
  - Vault uploads validate per-category MIME types and file sizes (`validateVaultFile`) and sanitize file names (`sanitizeStorageFileName`).
  - Phase 11 removed `image/svg+xml` from `ALLOWED_LOGO_MIMES` in `src/app/api/recruiter/company/logo/route.ts`, restricting company logo uploads to raster formats (`image/png`, `image/jpeg`, `image/webp`) to eliminate embedded SVG script XSS vectors.

---

## 5. AI Safety & Responsible Integrity Monitoring

- **Opt-In Document Extraction (`POST /api/documents/[id]/extract`):** Requires `consentGranted: true`, enforces a `30`-second per-document cooldown, instructs Gemini to ignore instructions embedded inside documents, validates outputs with Zod (`extractedDocumentPayloadSchema`), and requires explicit student confirmation before updating profile records.
- **Educational Video Worker (`worker/`):** Sanitizes untrusted PDF text against prompt-injection markers, validates Gemini output with Pydantic schemas, autoescapes Jinja2 HTML slide templates (`autoescape=True`), and never executes AI-generated code or shell commands with untrusted strings.
- **Video Interview & Integrity Guardrails (`src/lib/validation/integrity.ts`, `src/lib/integrity/use-integrity-monitor.ts`):**
  - Requires explicit `interview_consent_records.monitoring_consented === true` and `session.status === "in_progress"` before logging `integrity_events`.
  - Enforces `"Flag, not reject"` — no audio/video recording by default, no cheating probability calculation, no emotion/personality inference, no biometric recognition, and no automated rejection.

---

## 6. HTTP Security Headers & Secrets Hygiene

- **HTTP Security Headers (`next.config.ts`):** Configured globally on `/(.*)` and verified by E2E tests:
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(self), microphone=(self), geolocation=()`
- **Secrets Hygiene:** `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, and `TURN_CREDENTIAL` remain strictly server-side; static scans verify no `NEXT_PUBLIC_*` exposure, no `dangerouslySetInnerHTML`, and no `eval(`.
