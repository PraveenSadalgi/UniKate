# UniKate — Database Architecture & Security Policies

> **Phase:** Phase 2 — Supabase PostgreSQL Architecture, Migrations & RLS  
> **Primary Migrations:** `supabase/migrations/0001_*.sql` – `0010_*.sql`  
> **Consolidated Setup Script:** `supabase/consolidated_schema.sql`

---

## 1. Entity Relationship Overview

```mermaid
erDiagram
    PROFILES ||--o| STUDENT_PROFILES : extends
    PROFILES ||--o{ EDUCATION_RECORDS : owns
    PROFILES ||--o{ STUDENT_SKILLS : has
    PROFILES ||--o{ CERTIFICATIONS : earns
    PROFILES ||--o{ INTERNSHIPS : completes
    PROFILES ||--o{ PROJECTS : builds
    PROFILES ||--o{ ACHIEVEMENTS : wins
    PROFILES ||--o{ DOCUMENTS : uploads

    DOCUMENTS ||--o{ DOCUMENT_SHARING_REQUESTS : requested_for
    DOCUMENTS ||--o{ DOCUMENT_PERMISSIONS : granted_via
    DOCUMENTS ||--o{ DOCUMENT_ACCESS_LOGS : audited_by

    COMPANIES ||--o{ COMPANY_MEMBERS : has
    COMPANIES ||--o{ COMPANY_INVITATIONS : sends
    COMPANIES ||--o{ JOBS : publishes
    JOBS ||--o{ JOB_ELIGIBLE_COURSES : allows
    JOBS ||--o{ JOB_REQUIRED_SKILLS : requires
    JOBS ||--o{ APPLICATIONS : receives
    JOBS ||--o{ JOB_COMPATIBILITY_RESULTS : scores
    APPLICATIONS ||--o{ APPLICATION_STATUS_HISTORY : tracks

    PROFILES ||--o{ LEARNING_GENERATION_REQUESTS : requests
    LEARNING_GENERATION_REQUESTS ||--o| GENERATED_VIDEOS : produces
    GENERATED_VIDEOS ||--o| QUIZZES : includes
    QUIZZES ||--o{ QUIZ_QUESTIONS : contains
    QUIZ_QUESTIONS ||--|| QUIZ_QUESTION_ANSWERS : answer_key_server_only
    QUIZZES ||--o{ QUIZ_ATTEMPTS : attempted_in
    QUIZ_ATTEMPTS ||--o{ QUIZ_ANSWERS : records

    COMPANIES ||--o{ INTERVIEW_PANELS : configures
    INTERVIEW_PANELS ||--o{ PANEL_MEMBERS : assigns
    APPLICATIONS ||--o{ INTERVIEW_SESSIONS : schedules
    INTERVIEW_SESSIONS ||--o{ INTERVIEW_CONSENT_RECORDS : logs_consent
    INTERVIEW_SESSIONS ||--o{ INTEGRITY_EVENTS : flags
    INTERVIEW_SESSIONS ||--o| INTERVIEW_FEEDBACK : evaluates
```

---

## 2. Ordered Migration Files

| Migration | Scope |
| --- | --- |
| `0001_extensions_and_enums.sql` | `pgcrypto`, `btree_gist`, all PostgreSQL enums (`app_role`, `company_role`, `document_category`, `application_status`, `learning_stage`, `interview_status`, `integrity_event_type`, etc.), and `set_updated_at()` trigger helper |
| `0002_profiles_and_students.sql` | `profiles`, `student_profiles`, `education_records`, `student_skills`, `certifications`, `internships`, `projects`, `achievements`, and `handle_new_user()` auth signup trigger |
| `0003_academic_vault_and_sharing.sql` | `documents`, `document_sharing_requests`, `document_permissions`, `document_access_logs` |
| `0004_companies_and_recruitment.sql` | `companies`, `company_members`, `company_invitations`, `jobs`, `job_assignments`, `job_eligible_courses`, `job_required_skills`, `saved_jobs`, `applications`, `application_status_history`, `job_compatibility_results` |
| `0005_ai_learning_and_quizzes.sql` | `learning_generation_requests`, `generated_videos`, `quizzes`, `quiz_questions`, `quiz_question_answers` (server/worker-only), `quiz_attempts`, `quiz_answers` |
| `0006_interviews_and_integrity.sql` | `interview_panels`, `panel_members`, `interview_sessions` (with GiST double-booking exclusion constraints), `interview_consent_records`, `integrity_events`, `interview_feedback` |
| `0007_notifications_and_audit.sql` | `notifications`, `audit_logs`, and `supabase_realtime` publication wiring |
| `0008_storage_buckets_and_policies.sql` | 6 private buckets + 2 public-read asset buckets and `storage.objects` RLS policies |
| `0009_rls_helpers_triggers_and_rpcs.sql` | `SECURITY DEFINER` RLS helpers, privileged-field protection triggers, and transactional RPCs |
| `0010_enable_rls_and_policies.sql` | `ENABLE ROW LEVEL SECURITY` on all 38 public tables + granular role/ownership policies |

Regenerate `supabase/consolidated_schema.sql` after any migration edit with:

```powershell
npm run db:consolidate
```

---

## 3. Security & Authorization Controls

### 3.1 `SECURITY DEFINER` Helper Functions (`search_path = public`)
- `is_company_member(p_company_id)` — Verifies active membership in a company workspace.
- `has_company_role(p_company_id, p_roles)` — Enforces `company_owner`, `hiring_manager`, and `interviewer` subroles.
- `can_manage_job(p_job_id)` — Allows `company_owner`, or `hiring_manager` on assigned/open company jobs.
- `can_company_view_student(p_student_id)` — Allows company members to view student profiles only when the student has applied to that company's job (or set `passport_public = true`).
- `has_valid_document_permission(p_document_id)` — Verifies non-revoked, non-expired `document_permissions` for `company_owner` / `hiring_manager`.
- `is_interview_participant(p_session_id)` — Restricts interview session, consent, and integrity event access strictly to the candidate, assigned interviewer/panel, or authorized company owner/hiring manager.

### 3.2 Privileged Field & Integrity Triggers
- `trg_protect_profile_role` — Blocks authenticated users from mutating `profiles.role`.
- `trg_protect_company_verification` — Forces new companies to `is_verified = false`, `verification_status = 'unverified'`, and blocks client updates to verification fields.
- `trg_protect_last_company_owner` — Prevents removing or demoting the final active `company_owner`.
- `trg_protect_application_transitions` — Restricts student updates on `applications` strictly to withdrawing active applications (`status = 'withdrawn'`), blocking tampering with `internal_remarks` or setting `selected`/`shortlisted`.
- `trg_protect_notification_fields` — Restricts client updates on `notifications` to `is_read` and `read_at`.

### 3.3 Quiz Answer Key Protection
- `quiz_question_answers` has RLS enabled with **zero client policies**, making `correct_option_index` and `explanation` unreadable via Supabase client queries before submission.
- Students submit answers via the transactional `submit_quiz_attempt(p_quiz_id, p_answers)` RPC, which grades server-side and returns explanations only after recording the attempt.

### 3.4 Interview Scheduling & Queue Concurrency
- `no_interviewer_time_overlap` and `no_student_time_overlap` (`EXCLUDE USING gist`) prevent double-booking active interviews at the PostgreSQL constraint level.
- `student_check_in_interview(p_session_id)` and `admit_interview_candidate(p_session_id)` use `FOR UPDATE` row locks for race-free live queue transitions.

---

## 4. Storage Bucket Architecture

| Bucket | Visibility | Size Limit | Access Policy |
| --- | --- | --- | --- |
| `academic-documents` | **Private** | 25 MB | Student owner direct folder (`<uid>/...`); recruiters via short-lived signed URLs after `document_permissions` check |
| `resumes` | **Private** | 15 MB | Student owner direct folder (`<uid>/...`); recruiters via short-lived signed URLs |
| `learning-inputs` | **Private** | 30 MB | Student owner direct folder (`<uid>/...`) + Python worker service role |
| `learning-videos` | **Private** | 250 MB | Student owner read/delete (`<uid>/...`) + Python worker upload |
| `learning-thumbnails` | **Private** | 5 MB | Student owner read/delete (`<uid>/...`) + Python worker upload |
| `learning-subtitles` | **Private** | 2 MB | Student owner read/delete (`<uid>/...`) + Python worker upload |
| `profile-images` | Public Read | 5 MB | Authenticated owner write/delete under `<uid>/...` |
| `company-logos` | Public Read | 5 MB | Active `company_owner` / `hiring_manager` write/delete under `<company_id>/...` |

---

## 5. Applying Migrations to Supabase

1. Open your Supabase Dashboard → **SQL Editor**.
2. Paste and execute the contents of `supabase/consolidated_schema.sql` (or apply `supabase/migrations/0001_*.sql` through `0010_*.sql` sequentially via Supabase CLI).
3. Verify under **Authentication → Policies** and **Storage → Buckets** that all 38 tables have RLS enabled and all 8 buckets exist.
