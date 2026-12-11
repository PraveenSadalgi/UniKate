# UniKate

**From Learning to Getting Hired, Unified.**  
*Learn visually. Verify effortlessly. Hire fairly.*

UniKate is an AI-powered education-to-employment platform built by **Team LoadBalancers** that connects four unified pillars in one ecosystem:

1. **Learn:** Upload academic PDFs or enter topic prompts to generate narrated educational MP4 videos with WebVTT captions and server-graded quizzes (`worker/` + `/student/learning`).
2. **Verify:** Store academic documents privately in Supabase Storage, manage consent-based sharing requests with short-lived signed URLs, extract profile facts with explicit AI consent, and share a Digital Career Passport (`/student/vault`, `/passport/[slug]`).
3. **Match:** Discover opportunities ranked by a deterministic, explainable compatibility score (40% technical skills, 25% education, 20% projects/resume, 10% certifications, 5% career interests) with one-click `"Learn <Skill> with AI"` gap triggers (`/student/jobs`, `/student/applications`).
4. **Interview:** Schedule conflict-checked interviews, manage real-time waiting queues, conduct 1-to-1 native WebRTC video interviews, and review consent-based MediaPipe/browser integrity timelines under **"Flag, not reject"** (`/recruiter/interviews`, `/recruiter/queue`, `/interview/[sessionId]`, `/recruiter/integrity`).

---

## Repository Layout

- `src/` — Next.js `16.5.1` App Router application (Student Portal, Recruiter Portal, Route Handlers, Server Actions, WebRTC & MediaPipe hooks)
- `worker/` — Standalone Docker-ready Python AI Educational Video Generation Worker (`PyMuPDF`, `google-genai`, `edge-tts`, `Jinja2`, `Playwright`, `FFmpeg`/`FFprobe`)
- `supabase/` — Ordered migrations (`0001`–`0011`) and `consolidated_schema.sql`
- `tests/` — Vitest + React Testing Library unit/integration suites
- `e2e/` — Playwright Chromium E2E suite
- `docs/` — Architecture, database, setup, security, testing, limitations, and demo documentation

---

## Quick Start

```powershell
# 1. Configure environment variables and apply supabase/consolidated_schema.sql in Supabase
Copy-Item .env.example .env.local

# 2. Start Next.js development server
npm install
npm run dev

# 3. Start Python video generation worker (in a separate terminal)
worker\.venv\Scripts\python.exe -m unikate_worker.main
```

### Verification Commands

```powershell
npx next typegen
npm run typecheck
npm run lint
npm run test
worker\.venv\Scripts\python.exe -m pytest worker\tests -v
npm run build
```

---

## Documentation Index

- [Project Context](docs/PROJECT_CONTEXT.md)
- [Architecture Overview](docs/ARCHITECTURE.md)
- [Database Schema & RLS](docs/DATABASE.md)
- [Setup & Deployment Guide](docs/SETUP.md)
- [Security Review](docs/SECURITY_REVIEW.md)
- [Test Report](docs/TEST_REPORT.md)
- [Known Limitations](docs/KNOWN_LIMITATIONS.md)
- [Hackathon Demo Guide](docs/DEMO_GUIDE.md)
- [Development Progress](docs/DEVELOPMENT_PROGRESS.md)
