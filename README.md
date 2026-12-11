# UniKate — Next.js + Tailwind CSS

A responsive UniKate student/recruiter dashboard prototype built with Next.js App Router, TypeScript, Tailwind CSS, and Lucide icons. The visual system follows the supplied Contra-style `Design(1).md`; product workflows are adapted from the UniKate presentation.

## Requirements

- Node.js 18.18+ (Node.js 20 LTS recommended)
- npm

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Production build

```bash
npm run build
npm start
```

## Project structure

```text
src/
  app/
    globals.css
    layout.tsx
    page.tsx
  components/
    dashboard.tsx
public/
design.md
```

## Included

- Student and Recruiter portal switcher
- Responsive dark sidebar and sticky header
- Student dashboard with learning activity, profile completion, vault status, and matched opportunities
- Recruiter dashboard with drive KPIs, campus drives, interview queue, and review flags
- Demo feature views for AI Learning Studio, Verified Vault, and job discovery
- Tailwind theme tokens based on the supplied design specification

## Backend integration still required

The UI uses sample data and local state. Connect Supabase Auth, Postgres with Row Level Security, private Storage buckets, AI video generation, job matching, interview/WebRTC services, and client-side proctoring to enable production workflows. Do not treat demo credentials, document states, metrics, or job matches as real records.
