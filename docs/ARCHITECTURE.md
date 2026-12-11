# UniKate — Preliminary High-Level Architecture

> **Status:** Preliminary Baseline (Phase 0 — Pre-Initialization)  
> **Project:** UniKate (`Learn visually. Verify effortlessly. Hire fairly.`)  
> **Last Updated:** 2026-12-11

---

## 1. System Architecture Overview

UniKate is structured as a modular, multi-tier ecosystem consisting of:
1. **Unified Web Application (Next.js App Router + TypeScript):** Serves the public marketing pages, the **Student Portal**, and the **Recruiter / Company Portal**, plus secure Route Handlers and Server Actions.
2. **Shared Supabase Backend:** Provides **PostgreSQL** (with Row Level Security and transactional RPC/SQL functions), **Supabase Auth**, **Private & Public Storage Buckets**, and **Supabase Realtime** (for live notifications, interview queues, and WebRTC signaling).
3. **AI Educational Video Generation Worker (Python Service):** An asynchronous background worker service (separate from Vercel serverless functions, optionally Dockerized) that polls/claims generation jobs from Supabase, extracts PDF text via **PyMuPDF**, generates structured lesson JSON via **Gemini**, synthesizes audio via **Edge-TTS**, renders deterministic HTML/CSS templates via **Playwright (Chromium)**, composes MP4 videos via **FFmpeg/FFprobe**, and uploads assets to Supabase Storage.
4. **Real-Time Video Interview & Integrity Engine (Browser Client + Realtime):** Native **WebRTC** peer-to-peer media rooms signaled over authorized **Supabase Realtime** channels with configurable **STUN/TURN** servers, paired with consent-based client-side **MediaPipe Tasks Vision** and **Page Visibility / Media Devices APIs** for timestamped integrity event logging.

```mermaid
flowchart TB
    subgraph Client["Browser Client (Next.js App Router + React + Tailwind/ShadCN)"]
        Public["Public Website"]
        StudentUI["Student Portal"]
        RecruiterUI["Recruiter / Company Portal"]
        InterviewRoom["WebRTC Room + MediaPipe Integrity Monitor"]
    end

    subgraph NextServer["Next.js Server Layer (Route Handlers / Server Actions)"]
        AuthZ["Auth & Role/Company Authorization"]
        Matching["Deterministic Job Compatibility Engine"]
        GeminiAPI["Gemini API Integration (Extraction / Normalization)"]
        SignedURL["Short-Lived Signed URL Broker"]
    end

    subgraph Supabase["Supabase Platform"]
        SupaAuth["Supabase Auth"]
        PG["PostgreSQL + RLS + SQL Functions"]
        Storage["Supabase Storage (Private Vault / Videos / Public Logos)"]
        Realtime["Supabase Realtime (Notifications, Queues, Signaling)"]
    end

    subgraph VideoWorker["Separate Python Video Generation Worker"]
        Claim["Job Claimer & Stage Tracker"]
        PyMuPDF["PyMuPDF Extractor"]
        GeminiLesson["Gemini Structured Lesson & Quiz Generator"]
        EdgeTTS["Edge-TTS Narration"]
        PlaywrightRender["Jinja2 + Playwright Chromium Slide Renderer"]
        FFmpegCompose["FFprobe + FFmpeg MP4 Composer"]
    end

    Client <--> NextServer
    Client <--> SupaAuth
    Client <--> Realtime
    InterviewRoom <-->|"WebRTC P2P / STUN / TURN"| InterviewRoom
    NextServer <--> PG
    NextServer <--> Storage
    NextServer --> GeminiAPI
    VideoWorker <--> PG
    VideoWorker <--> Storage
    VideoWorker --> GeminiLesson
```

---

## 2. Major Modules & Dependency Map

| Module | Primary Responsibilities | Direct Dependencies |
| --- | --- | --- |
| **1. Identity, Auth & RBAC** | Registration, login, verification, password reset, session cookies, role guards (`student`, `company_owner`, `hiring_manager`, `interviewer`), onboarding routing | Supabase Auth, PostgreSQL `profiles` & `company_members` RLS |
| **2. Student Profile & Career Passport** | Education history, skills, projects, certifications, internships, achievements, selective-sharing Career Passport | Module 1, PostgreSQL student tables |
| **3. Academic Vault & Consent Sharing** | Private multi-category uploads, previews, signed URLs, recruiter access requests, student approve/revoke, access audit logs, opt-in AI extraction | Module 1, Supabase Storage (private buckets), Gemini API (with explicit consent) |
| **4. Recruiter Workspace & ATS** | Company creation, verification flag, team invites/roles, job & campus drive CRUD, candidate table/Kanban, status history, analytics | Module 1, Supabase Storage (logos), PostgreSQL company/job/application tables |
| **5. Explainable Job Matching & Skill Gap** | Hard eligibility check + deterministic weighted scoring (40/25/20/10/5), skill normalization, missing-skill detection, "Learn with AI" triggers | Modules 2, 4, PostgreSQL, optional Gemini normalization |
| **6. AI Learning Studio & Video Worker** | PDF/prompt validation, generation queue, Python worker pipeline (PyMuPDF -> Gemini -> Edge-TTS -> Jinja2/Playwright -> FFmpeg), MP4/thumbnail/subtitle storage, server-validated MCQ quizzes | Modules 1, 5, Supabase PG & Storage, Python runtime, Gemini API, Edge-TTS, Chromium, FFmpeg/FFprobe |
| **7. Interview Scheduling & Live Queue** | Panel & interviewer assignment, conflict-prevention DB constraints, waiting room, queue reordering, real-time queue state transitions (`Scheduled` -> `Completed`) | Modules 1, 4, Supabase Realtime, PostgreSQL transactional functions |
| **8. WebRTC Video & Integrity Engine** | Authorized 1:1 WebRTC room, Realtime signaling, STUN/TURN config, device checks, MediaPipe face/visibility/media-interruption events ("Flag, not reject"), consent log, recruiter feedback | Module 7, Browser MediaDevices/WebRTC/Visibility APIs, MediaPipe Tasks Vision, STUN/TURN |
| **9. Notifications & Audit Logging** | Real-time in-app notifications across application, document request, video completion, and interview events; immutable security audit trail | Modules 1–8, Supabase Realtime, PostgreSQL |

---

## 3. Core Cross-Pillar Data Flows

1. **Education-to-Employment Loop:**
   `Job Published (Recruiter)` -> `Eligibility & Deterministic Score (Student)` -> `Missing Skill Flagged` -> `AI Video Request Queued` -> `Python Worker Generates MP4 + Quiz` -> `Student Completes Lesson & Quiz` -> `Student Applies & Grants Document Access` -> `Recruiter Reviews & Shortlists`.
2. **Consent-Based Document Access Flow:**
   `Student Uploads to Private Bucket` -> `Recruiter Requests Access for Application` -> `Student Approves (Optional Expiry)` -> `Permission Row Written` -> `Backend Verifies Permission & Issues Short-Lived Signed URL` -> `Access Logged`.
3. **Interview & Queue Flow:**
   `Recruiter Schedules Panel/Slot (Conflict Check)` -> `Student Checks In to Waiting Room` -> `Realtime Queue Position Updates` -> `Recruiter Admits Next Candidate` -> `Candidate Records Integrity Consent` -> `WebRTC P2P Session via Realtime Signaling` -> `Integrity Events Logged` -> `Recruiter Submits Structured Feedback`.

---

## 4. Proposed Technology Stack Confirmation

| Layer | Confirmed Stack | Notes / Validation |
| --- | --- | --- |
| **Frontend** | Next.js (App Router), React, TypeScript (strict), Tailwind CSS, ShadCN/UI, Lucide React, Motion, Recharts, React Hook Form, Zod | Confirmed. Use `TypeScript` across all frontend/backend TS code (note: Section 15 mentions `Reactjs` alongside `React` and `TypeScript` in the initial text; standardized on React + TypeScript). |
| **Backend / BaaS** | Next.js Route Handlers & Server Actions, Supabase PostgreSQL (RLS + SQL RPCs), Supabase Auth, Supabase Storage, Supabase Realtime | Confirmed. All privileged mutations and signed URLs enforced server-side. |
| **AI SDK** | Official Google Gen AI SDK (`@google/genai` in TS, `google-genai` in Python) with structured JSON output + Zod/Pydantic validation | Confirmed. |
| **Video Worker** | Python, PyMuPDF (`fitz`), Google Gen AI SDK, `edge-tts`, `Jinja2`, `playwright` (Chromium), `ffmpeg` / `ffprobe` | Confirmed, deployed as a standalone worker (Docker-ready). |
| **Interview & Vision** | Native WebRTC, Supabase Realtime broadcast/presence, STUN/TURN, `@mediapipe/tasks-vision`, Browser MediaDevices & Page Visibility APIs | Confirmed. |
| **Testing & QA** | Vitest, React Testing Library, Playwright E2E, Pytest, `tsc --noEmit`, ESLint | Confirmed. |

---

## 5. Twelve Sequential Development Phases

1. **Phase 1:** Project initialization and dependency installation.
2. **Phase 2:** Supabase database architecture, migrations, and security policies.
3. **Phase 3:** Authentication, role-based authorization, and onboarding.
4. **Phase 4:** Complete UI/UX design system and dashboard layouts.
5. **Phase 5:** Student academic profiles and secure document vault.
6. **Phase 6:** Recruiter portal and job management.
7. **Phase 7:** Intelligent job matching and application management.
8. **Phase 8:** AI educational video generation and quiz engine.
9. **Phase 9:** Interview scheduling and real-time queue management.
10. **Phase 10:** WebRTC video interviews and responsible integrity monitoring.
11. **Phase 11:** Complete integration, security audit, and testing.
12. **Phase 12:** Deployment and hackathon demonstration preparation.

---

## 6. Identified Technical Risks & Integration Dependencies

1. **Missing Local System Binaries (`ffmpeg` / `ffprobe`):** Initial workspace/environment inspection confirmed `ffmpeg` and `ffprobe` are not installed on the local Windows `PATH`. The Phase 8 video worker requires both binaries locally (and in Docker for deployment).
2. **Python 3.14.0 Runtime Compatibility:** The host machine currently runs Python `3.14.0`. Some native/C-extension packages (such as `PyMuPDF`, `playwright`/`greenlet`, or `pydantic-core`) may not yet publish prebuilt wheels for Python 3.14 on Windows; a Python 3.11 or 3.12 virtual environment (or Docker) may be needed if wheel builds fail.
3. **External Credentials & Infrastructure Required Later:**
   - Supabase project URL, anon key, and service role key (plus storage bucket creation and Realtime enabled).
   - Gemini API key (subject to rate limits/quotas).
   - TURN server credentials (e.g., Metered/Coturn/Cloudflare) for WebRTC connections across strict corporate/campus NATs where STUN alone fails.
4. **Edge-TTS Service Stability:** `edge-tts` relies on an unofficial Microsoft Edge speech endpoint which can occasionally throttle or change; keeping the TTS adapter modular (as required) mitigates this risk.
5. **WebRTC Signaling & Queue Concurrency:** Simultaneous recruiter actions (admitting/reordering) and student refreshes require atomic PostgreSQL transactions/locks and idempotent state checks rather than client-only state.
6. **MediaPipe Model Loading & Performance:** `@mediapipe/tasks-vision` WASM/model assets must be bundled or reliably served and throttled appropriately so client CPU usage stays low during active WebRTC video encoding.
7. **Multi-Role RLS Complexity:** Company subroles (`company_owner`, `hiring_manager`, `interviewer`) and consent-gated student documents require carefully designed PostgreSQL helper functions (`SECURITY DEFINER` with `search_path` locked) to avoid recursive RLS policy errors while preventing privilege escalation.

---

## 7. Architectural Inconsistencies / Clarifications Noted (Without Silently Altering Requirements)

1. **TypeScript vs. "Reactjs" Mention in Tech Stack:** Section 15 lists `TypeScript` in the initial specification and `Reactjs` in a later section. Standardizing on **React + strict TypeScript** satisfies Mandatory Rule #4 ("Use TypeScript with strict type checking").
2. **Deterministic Scoring vs. AI Normalization:** Section 8.10 forbids AI-generated arbitrary match percentages while allowing AI skill extraction/normalization. To keep the scoring reproducible and testable, normalized skills must be persisted/cached deterministically rather than re-computed non-deterministically on every view.
3. **Recruiter Subroles vs. Interviewer Assignment Scope:** Section 7 gives `Hiring Manager` permissions over "authorized job postings" and `Interviewer` permissions over "assigned interview sessions." The Phase 2 schema must support both company-wide ownership (`company_owner`) and scoped assignments (`job_id` / `panel_id` / `session_id`) so these subrole boundaries are enforceable in RLS.
4. **Company Verification Status:** Section 10.2 requires companies not to appear verified without verification, while Section 6 prohibits a third institutional/admin portal in the MVP. Therefore, new companies must default to `unverified` / `pending`, with verification toggled only via direct database/backend administration until an admin workflow exists.
5. **No Default Interview Recording vs. Integrity Monitoring:** Section 12 prohibits recording interview audio/video by default, while Section 13 logs timestamped integrity events. The monitoring pipeline must inspect live frames in-memory and emit only structured event metadata (timestamps, event type, duration/count) without persisting video/audio frames or biometric embeddings.
