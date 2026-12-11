# UniKate — Known Limitations & MVP Scope Boundaries

1. **No Automated Issuer-Level Certificate Verification (MVP Scope):**
   - Pillar 2 (*Verify*) focuses on private Academic Vault storage, student-controlled consent permissions, short-lived signed URLs, access audit logs, and opt-in AI profile extraction.
   - AI-extracted resume/certificate fields always require explicit student confirmation and are **never** treated as proof of issuer authenticity. Cryptographic/registry issuer verification is future post-hackathon scope.

2. **No Third Institutional / Admin Portal (MVP Scope):**
   - UniKate operates two primary portals (`Student Portal` and `Recruiter / Company Portal`). New companies default to `unverified` (`verification_status = 'unverified'`) and cannot self-verify.

3. **Python Video Worker Host Requirements (`ffmpeg` / `ffprobe` & Chromium):**
   - Educational MP4 video generation runs asynchronously in `worker/` and must not run inside short-lived Vercel serverless functions.
   - Running the worker outside Docker requires `ffmpeg` and `ffprobe` binaries available on `PATH` (or configured via `FFMPEG_PATH` / `FFPROBE_PATH`) plus Playwright Chromium (`worker\.venv\Scripts\playwright.exe install chromium`). Deploying `worker/Dockerfile` bundles `ffmpeg` and Chromium automatically.

4. **Edge-TTS Upstream Dependency:**
   - Narration audio synthesis uses `edge-tts` via a modular adapter (`worker/src/unikate_worker/tts.py`), which depends on Microsoft's online Edge speech endpoint and network availability.

5. **WebRTC Traversal Across Strict NATs:**
   - Default configuration uses public STUN (`stun:stun.l.google.com:19302`). Restricted corporate or campus firewalls may require configuring a TURN relay (`NEXT_PUBLIC_TURN_URLS`, `TURN_USERNAME`, `TURN_CREDENTIAL`).

6. **MediaPipe Face Detector Model Asset Loading:**
   - WASM runtime binaries are served locally from `public/mediapipe/wasm/`, while the `blaze_face_short_range.tflite` model defaults to Google's MediaPipe CDN unless overridden by `NEXT_PUBLIC_MEDIAPIPE_FACE_MODEL_URL`.
   - If the `.tflite` model cannot load in an offline/restricted network, the room gracefully falls back to `browser_only` monitoring (Page Visibility, media track interruptions, and network disconnections) without disrupting the video call.

7. **Authenticated Playwright E2E Coverage:**
   - Automated Playwright E2E tests (`e2e/smoke.spec.ts`) verify public routes, HTTP security headers, protected route redirects, and `401` API rejections against a live production build. Multi-user WebRTC media streaming and email-verified Supabase Auth flows require a connected Supabase project during manual/live demo runs.
