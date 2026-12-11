# UniKate — Setup & Deployment Guide

## Prerequisites

- **Node.js** `v24.x` (tested on `v24.11.0`) and **npm** `11.x`
- **Python** `>=3.11` (tested on `3.14.0`; `3.12-slim` used in `worker/Dockerfile`)
- **Git**
- **FFmpeg & FFprobe** on `PATH` (for running the Python video worker outside Docker)
- **Supabase Project** (PostgreSQL, Auth, Storage, Realtime)
- **Gemini API Key** (`GEMINI_API_KEY`)

---

## 1. Environment Variables

Copy `.env.example` to `.env.local` (for Next.js) and configure `worker/.env` (or share `.env.local` locally):

```powershell
Copy-Item .env.example .env.local
```

Required variables:
- `NEXT_PUBLIC_APP_URL` — e.g. `http://localhost:3000` (or production Vercel URL)
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL (`https://<project-ref>.supabase.co`)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase anon/publishable key
- `SUPABASE_SERVICE_ROLE_KEY` — Server/worker-only service role key (**never** expose with `NEXT_PUBLIC_`)
- `GEMINI_API_KEY` — Server/worker-only Google Gemini API key
- `NEXT_PUBLIC_STUN_URLS` — Comma-separated STUN server URLs (`stun:stun.l.google.com:19302`)
- `NEXT_PUBLIC_TURN_URLS`, `TURN_USERNAME`, `TURN_CREDENTIAL` — Optional TURN relay for WebRTC across strict NATs
- `SUPABASE_URL`, `WORKER_POLL_INTERVAL_SECONDS`, `FFMPEG_PATH`, `FFPROBE_PATH` — Python worker config

---

## 2. Database & Storage Setup (Supabase)

1. Open your Supabase project's **SQL Editor**.
2. Execute `supabase/consolidated_schema.sql` (which runs ordered migrations `0001` through `0011`, creating all tables, GiST constraints, triggers, RPCs, storage buckets, RLS policies, and role `GRANT`s).
3. If your hosted SQL Editor logs a notice that `storage.objects` is not owned by the current role, verify Storage bucket policies in **Supabase Dashboard -> Storage -> Policies**.

---

## 3. Local Web Application Setup

```powershell
npm install
npm run dev
```

Verification scripts:

```powershell
npm run typecheck
npm run lint
npm run test
npm run build
```

Playwright E2E tests (after `npx playwright install chromium`):

```powershell
npx playwright test --reporter=list
```

---

## 4. Python Video Worker Setup (Local or Docker)

### Local Python Virtualenv

```powershell
python -m venv worker\.venv
worker\.venv\Scripts\python.exe -m pip install -r worker\requirements.txt
worker\.venv\Scripts\playwright.exe install chromium
worker\.venv\Scripts\python.exe -m unikate_worker.main
```

Run worker tests:

```powershell
worker\.venv\Scripts\python.exe -m pytest worker\tests -v
```

### Docker Deployment (`worker/Dockerfile`)

```powershell
docker build -t unikate-video-worker ./worker
docker run --rm --env-file .env.local unikate-video-worker
```

---

## 5. Production Deployment Architecture

1. **Web App (Vercel):** Deploy the Next.js root repository using `vercel.json`. Configure all public and server-only Next.js environment variables in Vercel Project Settings and set `NEXT_PUBLIC_APP_URL` to your deployed domain (plus add the redirect URL `<your-domain>/auth/callback` in Supabase Auth URL Configuration).
2. **Backend (Hosted Supabase):** PostgreSQL + Auth + Storage + Realtime via `supabase/consolidated_schema.sql`.
3. **Video Worker (Container Host — e.g., Railway / Fly.io / Cloud Run / VM):** Deploy `worker/Dockerfile` as a persistent background worker with `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `GEMINI_API_KEY`. Never run long FFmpeg/Playwright rendering jobs inside Vercel serverless functions.
