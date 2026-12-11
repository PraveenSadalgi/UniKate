# UniKate — Hackathon Demonstration Guide (Phase 12)

**Tagline:** *Learn visually. Verify effortlessly. Hire fairly.*  
**Headline:** *From Learning to Getting Hired, Unified.*

---

## 1. Pre-Demo Checklist

1. **Database Ready:** Ensure `supabase/consolidated_schema.sql` (migrations `0001`–`0011`) has been executed in your Supabase SQL Editor with RLS enabled and `GRANT`s applied.
2. **Environment Configured:** Confirm `.env.local` has valid `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, and `SUPABASE_URL`.
3. **Start Web App:**
   ```powershell
   npm run dev
   ```
   Open `http://localhost:3000`.
4. **Start Python Video Worker (separate terminal):**
   ```powershell
   worker\.venv\Scripts\python.exe -m unikate_worker.main
   ```
   *(Requires `ffmpeg`/`ffprobe` on `PATH`, or run via Docker using `worker/Dockerfile`.)*
5. **Prepare Two Browser Profiles:**
   - **Window A (Normal Chrome):** Signed in as **Recruiter (`company_owner`)**.
   - **Window B (Incognito / Second Profile):** Signed in as **Student**.

---

## 2. Live 5-Minute End-to-End Walkthrough

### Step 1 — Company Workspace & Job Posting (Pillar 3 Setup, Window A)
1. Sign up / sign in as a Recruiter and complete `/onboarding/recruiter` to create a company workspace (note company verification defaults transparently to `unverified`).
2. Open **Job Postings (`/recruiter/jobs`)** and publish a role (e.g., *Full-Stack Engineer Intern*) requiring `React`, `TypeScript`, `SQL`, and `Docker`, plus minimum CGPA/graduation year criteria.

### Step 2 — Academic Vault & Consent-Based Identity (Pillar 2: Verify, Window B)
1. Sign up / sign in as a Student and complete `/onboarding/student` with skills `React`, `TypeScript`, and `SQL` (intentionally leaving `Docker` missing for the learning loop).
2. Open **Academic Vault (`/student/vault`)**, drag-and-drop a PDF resume or marksheet into private storage, and optionally demonstrate **Extract with AI** (explicit opt-in consent dialog -> structured review -> student confirmation).
3. Open the shareable **Digital Career Passport (`/passport/<slug>`)** to show public academic portfolio visibility while private vault files remain locked.

### Step 3 — Explainable Job Matching & Learning Loop (Pillars 3 & 1: Match -> Learn, Window B)
1. Open **Recommended Jobs (`/student/jobs`)** and locate the published *Full-Stack Engineer Intern* posting.
2. Show the deterministic **40 / 25 / 20 / 10 / 5 compatibility breakdown**, matched skills (`React`, `TypeScript`, `SQL`), and missing skill (`Docker`).
3. Click **"Learn Docker with AI"** -> navigates directly to **AI Learning Studio (`/student/learning`)** with `Docker` pre-filled.
4. Submit the generation request -> observe real stage updates (`queued` -> `extracting_content` -> `generating_script` -> ... -> `completed`) driven by the Python worker, play the narrated MP4 with WebVTT subtitles, and submit the server-graded MCQ quiz.

### Step 4 — Application, Consent Request & Shortlisting (Window B -> Window A)
1. Apply for the job from `/student/jobs`, selecting a vault resume and granting application document access.
2. In Window A (**Applicants `/recruiter/applications`**), inspect the candidate's compatibility breakdown, click **Request Document Access** for an additional marksheet, and approve it in Window B (`/student/vault`), then preview via short-lived signed URL.
3. Move the candidate to **Shortlisted**.

### Step 5 — Scheduling, Live Queue & WebRTC Interview (Pillar 4: Interview, Windows A & B)
1. In Window A (**Interview Schedule `/recruiter/interviews`**), create an interview panel/slot for the shortlisted candidate.
2. In Window B (**Interviews `/student/interviews`**), test camera/microphone and click **Check In** to enter the real-time virtual waiting room (showing queue position and anonymized estimated wait time).
3. In Window A (**Live Queue `/recruiter/queue`**), click **Admit Candidate**, then open **`/interview/<sessionId>`** in both windows.
4. In Window B, review and save **Informed Consent** ("Flag, not reject", zero default recording, accommodation option), then click **Join Video Room** in both windows to establish the live WebRTC video/audio call.
5. Demonstrate a transient tab switch (`page_hidden`) -> observe it appear in real time in the interviewer's **Integrity Event Timeline** alongside neutral context guidance.
6. Submit **Structured Interview Feedback** (scores + recommendation + `Share with student` + suggested AI learning topics), click **Complete & End**, and review the full report in **`/recruiter/integrity`** and Window B's **`/student/interviews`**.
