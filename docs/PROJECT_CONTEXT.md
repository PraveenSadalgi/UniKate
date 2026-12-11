# MASTER PROJECT CONTEXT — UNIKATE

## 1. Introduction and Role

We are building a complete, functional, AI-powered education-to-employment platform called **UniKate**.

This document establishes the persistent master project context across all development phases (Phases 1–12). All subsequent development must follow this context unless explicitly modified by the project owner.

---

## 2. Project Identity

- **Project Name:** UniKate
- **Team Name:** LoadBalancers
- **Domain:** Education Technology, Artificial Intelligence, and Recruitment Technology
- **Hackathon Theme:** Education Sector
- **Tagline:** Learn visually. Verify effortlessly. Hire fairly.
- **Primary Headline:** From Learning to Getting Hired, Unified.

### Project Description

UniKate is a unified AI-powered education-to-employment ecosystem that connects personalized learning, academic credential management, intelligent job discovery, and structured corporate recruitment within a single platform.

It enables students to learn complex academic concepts through AI-generated educational videos, securely manage academic documents and achievements, discover relevant employment opportunities, and participate in structured online interviews.

Simultaneously, companies can publish job opportunities, manage recruitment drives, discover suitable candidates, review academic credentials with student consent, schedule interviews, and conduct interviews with AI-assisted integrity monitoring.

---

## 3. Problem Statement

The current student journey is fragmented across multiple disconnected platforms. Students use separate applications for learning, academic document storage, job discovery, career preparation, and interviews.

### Problems Faced by Students

- Frequent dependence on static PDFs and lengthy academic notes that are difficult to understand.
- Learning resources are not always personalized to individual learning requirements.
- Academic documents (marksheets, certificates, resumes, achievements) are scattered across folders and platforms.
- Difficulty identifying job opportunities relevant to academic qualifications, skills, and interests.
- Lack of clarity on missing skills needed to become eligible for particular job roles.
- Poorly coordinated campus recruitment and interview processes.
- Lack of a unified digital academic and professional identity.

### Problems Faced by Companies

- Significant effort reviewing applications and filtering candidates.
- Conventional resumes do not always provide sufficient evidence of academic and practical qualifications.
- Inefficient review of student academic documents.
- Heavy administrative coordination across multiple recruitment drives and applicants.
- Disorganized interview scheduling and candidate waiting queues.
- Remote interview integrity concerns.
- Recruitment activities distributed across disconnected tools.

### Core Problem

Learning, academic credentials, and recruitment currently exist as separate ecosystems despite being interconnected stages of a student's career journey. UniKate bridges this disconnect.

---

## 4. Project Vision

Create a centralized ecosystem supporting students from academic learning to professional career placement:

`Academic Learning -> Academic Achievements -> Professional Skills -> Relevant Opportunities -> Interviews -> Employment`

- **For Students:** Learn effectively, organize academic achievements, discover relevant career opportunities, understand missing skills, develop additional knowledge, apply for jobs, attend structured interviews, and receive actionable career feedback.
- **For Companies:** Discover relevant student talent, manage job postings and recruitment drives, review academic and professional qualifications, organize recruitment workflows, conduct structured interviews, and make informed hiring decisions.

---

## 5. Four Core Pillars

1. **Pillar 1 — Learn:** AI-powered educational content generation. Students upload academic PDFs or enter topic prompts and receive structured, narrated educational videos with knowledge-check quizzes.
2. **Pillar 2 — Verify:** Secure academic portfolio and consent-based document management. Students centrally manage qualifications, achievements, certificates, resumes, and professional documents. MVP focuses on secure storage, document review, and controlled sharing (automated issuer-level authenticity verification is future scope).
3. **Pillar 3 — Match:** Intelligent and explainable job discovery based on courses, qualifications, skills, certifications, resumes, projects, and career interests.
4. **Pillar 4 — Interview:** Structured interview management and responsible AI-assisted integrity monitoring with scheduled interviews, live queues, and browser-based video interviews with timestamped integrity event reporting.

---

## 6. Platform Architecture Overview

- **Two Primary Interfaces:**
  1. Student Portal
  2. Recruiter / Company Portal
- **Shared Backend:** Supabase (PostgreSQL, Auth, Storage, Realtime, RLS, transactional SQL functions/constraints) + Next.js App Router Route Handlers / Server Actions.
- **Two Specialized Processing Modules:**
  1. AI Educational Video Generation Engine (separate Python worker)
  2. Real-Time Interview and Integrity Monitoring Engine (WebRTC + Supabase Realtime signaling + client-side MediaPipe Tasks Vision)
- **MVP Scope Constraint:** Do not introduce a third public-facing institutional portal during the initial hackathon MVP.

---

## 7. User Roles and Permissions

- **Student:** Register/authenticate, complete academic & professional profile, manage personal info, upload academic documents, manage achievements/certifications/projects, control document-sharing permissions, generate educational videos, attempt quizzes, explore personalized jobs, save/apply/track jobs, receive interview invitations, join interview queues, attend interviews, receive permitted recruiter feedback.
- **Company Owner (Recruiter Portal):** Register & create company workspaces, manage company info, manage authorized employees/interviewers, publish & manage jobs, create recruitment drives, manage applications, review recruitment analytics, schedule interviews, manage hiring operations.
- **Hiring Manager (Recruiter Portal):** Manage authorized job postings, review candidate applications, request academic document access, shortlist candidates, schedule interviews, update application statuses, coordinate recruitment workflows.
- **Interviewer (Recruiter Portal):** View assigned interview sessions, manage authorized interview queues, conduct interviews, review integrity event logs, submit interview feedback.

All permissions must be enforced through backend authorization and PostgreSQL RLS policies.

---

## 8. Student Portal — Feature Requirements

### 8.1 Student Authentication
- Email/password registration, email verification, sign-in, sign-out, password reset, persistent sessions, role-based redirection, onboarding via Supabase Auth. (Google OAuth not required for MVP.)

### 8.2 Student Onboarding
- Full name, email, profile photo, institution/college, university, degree/course, specialization, current semester, graduation year, academic performance, technical skills, soft skills, certifications, career interests, preferred job roles, preferred work locations. Optional fields can be completed later.

### 8.3 Student Dashboard
- Welcome message, profile completion, academic document summary, skills & achievements, recommended jobs, recently generated educational videos, upcoming interviews, application status, notifications, quick actions — all backed by real Supabase data.

### 8.4 Academic and Professional Profile
- Personal info, academic qualifications, education history, current degree/semester, skills, certifications, internships, work experience, projects, hackathon achievements, competition awards, professional achievements, GitHub, portfolio links, LinkedIn, career interests. Editable anytime.

### 8.5 Smart Academic Document Vault
- Categories: 10th marksheet, 12th marksheet, diploma certificate, semester marksheets, degree certificate, internship certificate, course completion certificate, hackathon certificate, achievement certificate, resume, project report, recommendation letter, other.
- Features: Drag-and-drop upload, preview, secure downloads, rename, replace, delete, search, filter, upload progress, file validation, status tracking.
- Private Supabase Storage buckets; never publicly accessible by default.

### 8.6 Consent-Based Document Sharing
- Recruiters request access to relevant documents when reviewing applications.
- Students can approve, reject, grant temporary access, revoke permissions, and review access history.
- Enforced via authorization policies and short-lived signed URLs (no permanent public URLs).

### 8.7 AI-Assisted Document Extraction
- Optional AI extraction from resumes/certificates (name, institution, degree, skills, certifications, internships, projects, achievements).
- Requires explicit student permission before sending private documents to external AI services.
- Student reviews and confirms extracted data before profile update. Not treated as proof of authenticity.

### 8.8 Digital Career Passport
- Comprehensive portfolio built from confirmed academic info, skills, projects, and achievements with selective sharing while keeping private documents protected.

### 8.9 Smart Job Discovery & 8.10 Explainable Job Compatibility
- Dynamic recommendations considering degree, course, specialization, graduation year, academic eligibility, technical skills, resume info, projects, certifications, career interests, preferred locations.
- Mandatory eligibility evaluated first, followed by deterministic weighted scoring:
  - Technical skill relevance: 40%
  - Educational relevance: 25%
  - Projects & resume relevance: 20%
  - Certification relevance: 10%
  - Career interest alignment: 5%
- Documented, reproducible, testable. No arbitrary AI-generated percentages (AI may assist with skill extraction, normalization, and explanations). Compatibility score = profile alignment, not hiring probability.

### 8.11 Learning-to-Employment Integration
- Missing job skills trigger "Learn <Skill> with AI" recommendations linking directly to AI Learning Studio.
- Quiz completion records learning evidence (not independently verified professional competency).

### 8.12 Job Application Management
- Review details, check eligibility, select/upload resume, optional cover letter, grant access to supporting documents, submit, track status, withdraw when permitted.
- Statuses: `Applied`, `Under Review`, `Shortlisted`, `Interview Scheduled`, `Interviewing`, `Selected`, `Rejected`, `Withdrawn`.
- Prevent duplicate applications; display visual status timeline.

### 8.13 Student Interview Dashboard & 8.14 Notifications
- Upcoming interviews, instructions, check-in, virtual waiting room, queue position, estimated wait time, camera/mic test, join authorized session, completed history, recruiter-approved feedback.
- Real-time in-app notifications for applications, shortlisting, document requests, interviews, queue updates, results, video generation completion, and system events.

---

## 9. AI Educational Video Generation Engine

- **Input:** Academic PDF, topic prompt, or concept/question + level, language, approximate duration, narration voice.
- **Pipeline:** Input validation -> secure storage -> learning request in Supabase -> Python worker claims request -> PyMuPDF extracts PDF text/page refs -> Gemini analyzes & generates structured JSON lesson script/storyboard/quiz -> Edge-TTS generates per-scene narration audio -> safe HTML/CSS slide templates populated (Jinja2) -> Playwright renders in headless Chromium & captures frames -> FFprobe reads narration durations -> FFmpeg syncs visuals + audio, encodes MP4, generates thumbnails/subtitles -> uploaded to Supabase Storage -> quiz & metadata saved -> student notified.
- **Stages:** `Queued`, `Extracting educational content`, `Generating lesson script`, `Creating storyboard`, `Generating narration`, `Rendering slides`, `Composing video`, `Uploading video`, `Completed`, `Failed` (real backend progress only, no fake timers).
- **Quizzes:** 4-option MCQs, server-side answer validation (answers never exposed before submission), explanations, attempt history.
- **Safety:** Ground PDFs in source material, validated JSON schemas, bounded retries, prompt-injection mitigation, no arbitrary AI-generated code execution, file/rate limits, disclaimer on AI accuracy.

---

## 10. Recruiter and Company Portal

- **Auth & Workspace:** Recruiter auth, company profile (name, logo, website, industry, description, size, HQ, contact, verification status — never marked verified without verification), employee management (invitations, role permissions, isolation).
- **Dashboard & Analytics:** Real DB metrics (active jobs, vacancies, applications, shortlisted, upcoming/completed interviews, selected, funnel, status distribution).
- **Job & Campus Drive Management:** Create, edit, publish, pause, close jobs with full eligibility, salary, skills, deadline, campus drive, and interview process fields.
- **Applicant Tracking:** Search/filter candidates, view compatibility explanations, request document access, shortlist/reject, schedule interviews, status updates, internal remarks, status history, table & Kanban views. Recruiters make final hiring decisions.
- **Interview Feedback:** Technical assessment, strengths, areas for improvement, remarks, final recommendation, student-visible feedback (can suggest learning topics).

---

## 11. Structured Interview Scheduling & Queue Management

- **Recruiter Scheduling:** Select shortlisted candidates, create interview panels, assign interviewers, define durations, schedule multiple candidates, reorder queues, reschedule, cancel, manage no-shows. Conflict prevention via backend validation and DB constraints.
- **Student Waiting Room:** Scheduled time, instructions, status, queue position, candidates ahead, estimated wait time, device check, join action (no confidential info about other candidates leaked).
- **Live Queue States:** `Scheduled`, `Checked In`, `Waiting`, `Up Next`, `In Progress`, `Completed`, `No Show`, `Cancelled`, `Rescheduled`.
- **Realtime:** Supabase Realtime updates; consistent across refreshes, disconnects, and concurrent recruiter actions.

---

## 12. Built-In Video Interview System

- Browser-based 1-to-1 video interviewing using **native WebRTC**, authorized **Supabase Realtime** channels for signaling, and configurable **STUN/TURN** servers.
- Features: Remote/local video, mic/camera toggles, device selection, duration timer, connection status, reconnection handling, end interview action, strict participant authorization, transparent permission requests, clean stream teardown, no default recording.

---

## 13. AI-Assisted Interview Integrity Monitoring

- Responsible, consent-based monitoring using **MediaPipe Tasks Vision** (client-side CV) and **Page Visibility / Media Devices APIs**.
- Observable events (with configurable persistence thresholds and cooldowns): multiple faces in frame, face not visible for sustained period, page hidden, camera/mic interruptions, network disconnections.
- **Core Principle: Flag, not reject.** Never auto-reject, never compute cheating probabilities, never infer dishonesty/emotion/personality, never use biometric identity recognition, never inspect unrelated apps/tabs, never secretly record. Require informed consent and support accommodations.

---

## 14. Technology Stack

- **Development Environment:** Google Antigravity, Git/GitHub, npm, Windows-compatible commands.
- **Frontend:** Next.js App Router, React, TypeScript, Tailwind CSS, ShadCN/UI, Lucide React, Motion, Recharts, React Hook Form, Zod.
- **Backend:** Next.js Route Handlers, secured Server Actions, Supabase (PostgreSQL, Auth, Storage, Realtime, RLS, SQL functions/constraints).
- **AI Intelligence:** Gemini API via Official Google Gen AI SDK, structured JSON responses, schema validation.
- **Video Generation Engine:** Python, PyMuPDF, Gemini, Edge-TTS, Jinja2, Playwright (Chromium), FFmpeg, FFprobe (deployed as a separate worker, optionally Dockerized — never inside short-lived Vercel functions).
- **Interview Engine:** Native WebRTC, Supabase Realtime signaling, STUN/TURN, MediaPipe Tasks Vision, Media Devices API, Page Visibility API.
- **Testing:** Vitest, React Testing Library, Playwright E2E, Pytest, TypeScript (`tsc`), ESLint.

---

## 15. UI/UX & Navigation Requirements

- **Visual Identity:** Primary `#2563EB`, Deep Navy `#0F172A`, Light Blue `#EFF6FF`, Success Green `#10B981`, Background `#F8FAFC`, Border `#E2E8F0`, clean white surfaces, modern sans-serif typography, accessible contrast, responsive (desktop/tablet/mobile).
- **Public Routes:** Home, Features, How It Works, For Students, For Companies, About, Sign In, Get Started.
- **Student Portal:** Overview, My Profile, Academic Vault, AI Learning Studio, Recommended Jobs, Saved Jobs, My Applications, Interviews, Notifications, Settings.
- **Recruiter Portal:** Overview, Company Profile, Team Members, Job Postings, Candidates, Applications, Interview Schedule, Live Interview Queue, Integrity Reports, Recruitment Analytics, Notifications, Settings.

---

## 16. Development Methodology (12 Sequential Phases)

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

## 17. Mandatory Rules & Documentation

- Follow all 30 mandatory development instructions (inspect before edit, preserve working code, strict TS, real Supabase data, no fabricated AI/video/stream outputs, backend authz, RLS, no secret leaks, real tests before completion, etc.).
- Maintain documentation suite: `README.md`, `docs/PROJECT_CONTEXT.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/SETUP.md`, `docs/DEVELOPMENT_PROGRESS.md`, `docs/SECURITY_REVIEW.md`, `docs/TEST_REPORT.md`, `docs/KNOWN_LIMITATIONS.md`, `docs/DEMO_GUIDE.md`.
