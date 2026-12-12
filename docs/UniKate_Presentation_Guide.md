# UniKate — Presentation & Understanding Guide

**Deck File:** `docs/UniKate_Presentation.pptx` (12 widescreen 16:9 slides with embedded speaker notes)  
**Project:** UniKate — *From Learning to Getting Hired, Unified.*  
**Tagline:** *Learn visually. Verify effortlessly. Hire fairly.*  
**Team:** LoadBalancers

---

## Slide-by-Slide Overview & Presenter Script

### Slide 1 — Title & Hook
- **Visual Focus:** UniKate hero branding + 4 Pillar summary cards (**Learn**, **Verify**, **Match**, **Interview**).
- **What to Say (~20s):** Introduce Team LoadBalancers and the core insight: students currently study from static PDFs, track documents across scattered folders, apply blindly on job boards, and interview in ad-hoc video rooms. UniKate unifies all four stages on one connected platform.

### Slide 2 — The Problem Statement
- **Visual Focus:** Two-column comparison (**Problems Faced by Students** vs **Problems Faced by Recruiters**).
- **Key Takeaway:** Disconnected tools create friction on both sides — students lack visual learning, structured credential sharing, and skill-gap clarity, while recruiters struggle with manual screening, unorganized interview queues, and remote integrity concerns.

### Slide 3 — Solution & Four Core Pillars
- **Visual Focus:** Four vertical pillar cards:
  1. **Learn Visually** — Topic/PDF → Narrated MP4 video + chapters + quizzes
  2. **Verify Effortlessly** — Private Vault + Consent Expiry + Voice/Chat **UniBot** + Career Passport + ATS PDF
  3. **Match Intelligently** — Deterministic 40/25/20/10/5 fit rubric + Skill-Gap Learning Paths + AI Mock Interviews
  4. **Hire Fairly** — Recruiter ATS + Conflict-free scheduling + Realtime queues + WebRTC + Flag-Not-Reject monitoring

### Slide 4 — End-to-End Closed Feedback Loop
- **Visual Focus:** Two horizontal tracks showing the 6-step Student Journey and 6-step Recruiter ATS Workflow feeding into one closed loop (`Missing Skill / Weak Mock Answer → AI Video → Quiz Evidence → Improved Fit`).
- **Why Judges Love This:** This closed feedback loop distinguishes UniKate from being "just another job portal" or "just another AI wrapper."

### Slide 5 — Pillar 1: AI Educational Video Engine
- **Visual Focus:** 6-step asynchronous pipeline (`Prompt/PDF → PyMuPDF → Gemini JSON → Edge-TTS → Playwright Chromium → FFprobe/FFmpeg MP4`) + playback & quiz guardrails.
- **Technical Highlights to Mention:**
  - Runs as a containerized Python background worker (`worker/`).
  - Never executes arbitrary AI-generated HTML/JS; Playwright renders controlled templates.
  - Video player includes **clickable scene chapters**, **key concepts**, **copyable code examples**, and **server-graded quizzes** whose answers never leave the backend pre-submission.

### Slide 6 — Pillar 2: Smart Document Vault, Voice AI Buddy & Career Passport
- **Visual Focus:** Three cards covering Vault security, **UniBot Profile Buddy**, and Career Passport + ATS PDF export.
- **Technical Highlights to Mention:**
  - Marksheets & resumes sit in private Supabase Storage buckets with 120-second signed URLs.
  - Recruiters request access; students approve with time limits (`7 / 14 / 30 days`) tracked by **live expiry countdowns** (`Expires in 3h 15m`, `Expired`, `Revoked`).
  - Bottom-right **UniBot** lets students speak (`SpeechRecognition`) or chat to auto-fill profile fields and export a single-column **ATS Resume PDF** (`/student/profile/resume`).

### Slide 7 — Pillar 3: Explainable Matching & AI Mock Interviews
- **Visual Focus:** Deterministic scoring bar breakdown (`40% Skills · 25% Education · 20% Projects/Resume · 10% Certifications · 5% Career Interests`) + Skill-Gap Path cards + AI Mock Interview modal.
- **Technical Highlights to Mention:**
  - Mandatory eligibility runs *before* scoring.
  - Skill matching uses canonical aliases (e.g., `ts → typescript`, `k8s → kubernetes`), never arbitrary LLM match percentages.
  - Per-job **AI Mock Interview** conducts a 5-question voice/text round and turns weak spots into 1-click AI revision video links.

### Slide 8 — Pillar 4: Interview Scheduling, WebRTC & Ethical Integrity
- **Visual Focus:** Three columns covering Scheduling/Queueing, Native WebRTC, and **Flag, Not Reject** Monitoring.
- **Technical Highlights to Mention:**
  - Conflict validation prevents double-booked slots; Supabase Realtime powers live waiting room positions.
  - 1-on-1 browser WebRTC uses configurable STUN/TURN and does not record video/audio by default.
  - MediaPipe (multiple faces / face absent) + browser visibility/media drops run with persistence & cooldown thresholds. At **2 strikes**, students receive a clear warning; at **3 strikes**, their room session closes automatically — while audit logs remain visible only to authorized recruiters.

### Slide 9 — System Architecture & Tech Stack
- **Visual Focus:** Four horizontal architectural layers (`Next.js 16 + React 19 UI` → `API Routes & Zod` → `Supabase PostgreSQL + RLS + Private Storage + Realtime` → `Python Docker Video Worker`).

### Slide 10 — Security, Privacy & Responsible AI Guardrails
- **Visual Focus:** Four guardrail cards covering Private Storage, RBAC + Quiz Integrity, Bounded AI JSON validation, and Ethical Consent-First Monitoring (zero emotion recognition or biometric scoring).

### Slide 11 — 5-Minute Live Demo Flow
- Walk cleanly across:
  1. Voice/Chat profile fill via **UniBot** (`/student/profile`)
  2. Job match breakdown & missing-skill link (`/student/jobs`)
  3. Generated MP4 chapters, code copy, quiz & AI Mock Interview (`/student/learning` & `/student/jobs`)
  4. Vault expiry countdowns & ATS PDF Resume (`/student/vault` & `/student/profile/resume`)
  5. Recruiter ATS shortlist, doc request & live queue admit (`/recruiter/applications` & `/recruiter/queue`)
  6. Live WebRTC room & recruiter integrity timeline (`/interview/[sessionId]`)

### Slide 12 — Verification & Roadmap
- Built prototype stats: **4 Unified Pillars · 58 Built Routes · 14 Test Files / 58 Passing Tests · 100% Real Backend Persistence**.
- Next steps post-hackathon: **Cryptographic Issuer Verification (DigiLocker / W3C)**, **Institutional TPO Analytics**, and **Multilingual Video Localization**.

---

## Likely Judge Questions & Crisp Answers

1. **"How do you prevent Gemini from hallucinating match scores?"**
   - *Answer:* Gemini is **never** used to score candidate compatibility. Compatibility is 100% deterministic in TypeScript (`40/25/20/10/5` weighted formula after mandatory eligibility checks), so two identical profiles always yield the exact same auditable score.
2. **"Does the AI video generator fake progress or render slides client-side?"**
   - *Answer:* No. Submitting a request writes a row in `learning_generation_requests` that our Python worker polls asynchronously across 10 real stages using PyMuPDF, Gemini 2.5 Flash, Edge-TTS, headless Chromium via Playwright, and FFmpeg/FFprobe before uploading the final `.mp4`, `.vtt`, and thumbnail to Supabase Storage.
3. **"Isn't AI proctoring unfair to students who look away or have poor Wi-Fi?"**
   - *Answer:* That's why our core rule is **Flag, not reject** — plus persistence/cooldown filters, upfront consent & accommodation notes, zero emotion/biometric inference, and context-aware recruiter review.
4. **"How do you verify certificates aren't fake in the MVP?"**
   - *Answer:* In the Round 2 MVP, the Vault focuses on private storage, consent-gated temporary sharing, and full access audit logs; we explicitly surface that AI extraction is not issuer authentication, and cryptographic issuer verification (e.g., DigiLocker/university keys) is our immediate post-hackathon milestone.
