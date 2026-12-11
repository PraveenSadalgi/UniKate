# UniKate Dashboard — Design Specification

**Version:** 1.0  
**Platform:** Next.js App Router + Tailwind CSS  
**Visual reference:** `Design(1).md` (Contra-style dashboard scheme)  
**Product source:** UniKate presentation (`UniKate - Slidev.pdf`)

## 1. Design direction

Retain the reference design's high-contrast dark sidebar, white content canvas, pastel action cards, restrained borders, rounded pill actions, and generous whitespace. Replace Contra's independent-work features with UniKate's student and recruiter journeys.

## 2. Layout

- Fixed desktop sidebar: `240px` wide, `100vh`, `#12131A` background.
- Main content: fluid width, `lg:pl-[240px]`, white canvas, max width `1440px`.
- Top header: `64px` high, sticky, white with subtle bottom border.
- Content padding: `20px` mobile and `32px` desktop.
- Sidebar becomes a slide-over drawer below the desktop breakpoint.
- Main dashboard cards use responsive CSS grids and stack on narrow screens.

## 3. Color tokens

| Token | Hex | Use |
|---|---|---|
| Sidebar dark | `#12131A` | Navigation background |
| Sidebar active | `#343744` | Selected navigation item |
| Canvas white | `#FFFFFF` | Main content and cards |
| Subtle surface | `#F7F8FA` | Status cards and secondary surfaces |
| Border subtle | `#E6E8EC` | Card outlines and dividers |
| Pastel lavender | `#E0DBFA` | Learning Studio action |
| Pastel ice blue | `#EAF0F6` | Opportunities action |
| Pastel lime | `#EDF9A6` | Verified Vault action |
| Mint | `#D8F2E7` | Verified / positive status |
| Blue | `#DCE8FC` | Information / matching |
| Amber | `#FCE7C2` | Pending / attention |
| Rose | `#F8DADD` | Proctoring review flags |
| Primary CTA | `#1C1D24` | Solid dark pill buttons |
| Text primary | `#12131A` | Headings and key values |
| Text secondary | `#5B616E` | Descriptions |
| Text muted | `#8A909E` | Supporting labels |

## 4. Typography

- Primary font: Inter, system sans-serif fallback.
- Greeting / page H1: `27–28px`, semibold, tight tracking.
- Section heading: `17–18px`, semibold.
- Card heading: `14–15px`, semibold.
- Body: `12–14px`, regular, line-height around `20px`.
- Metadata: `10–11px`.
- Metric: `28–32px`, semibold.

## 5. Spacing, borders and elevation

- Base spacing unit: `4px`.
- Grid gaps: `12–16px`.
- Section spacing: `28–32px`.
- Hero / analytics radius: `16px`.
- Status card radius: `12px`.
- Sidebar item radius: `8px`.
- Buttons and filter pills: fully rounded.
- Minimal shadows; rely on `1px solid #E6E8EC` borders and pastel fills.
- Hover states use subtle surface darkening and border contrast.

## 6. Application shell

### Sidebar

- UniKate wordmark with sparkle mark and small AI tag.
- Demo user profile: Jane Smith.
- Student navigation: Home, AI Learning Studio, Verified Vault, Find opportunities, Interview room, My courses, Saved, Settings.
- Recruiter navigation: Home, Campus drives, Candidates, Interview queue, Review flags, Company profile, Settings.
- Active item uses a lighter charcoal pill.

### Header

- Current page title on left.
- Student / Recruiter portal switcher.
- Messages and notifications icon actions.
- User avatar on right.

## 7. Student dashboard

- Welcome greeting and date.
- Three pastel quick actions: Learn something new, Find your next opportunity, Keep your credentials ready.
- Workspace status strip: Learning, Verified vault, Applications.
- Activity analytics card with timeframe controls and a learning-minutes trend chart.
- Profile completion card.
- Matched opportunities list with match percentages and role actions.

## 8. Recruiter dashboard

- Welcome greeting and date.
- Recruiter quick actions (Create a campus drive, Review candidates, Manage interviews) live in a dedicated QUICK ACTIONS group in the left sidebar; they are removed from the dashboard content grid. Each shortcut has a pastel icon tile and navigates to its corresponding workspace.
- Four KPI cards: Open drives (pastel blue), Total applicants (mint), Shortlisted (lavender), Interviews today (lime). Each metric uses a distinct soft-color surface.
- Active campus drives list with live/draft statuses.
- Interview queue summary: Waiting, Up next, In interview.
- Rose review-flags notice. Proctoring flags are for human review and do not automatically reject candidates.

## 9. Feature views

- **AI Learning Studio:** PDF selection UI, topic prompt, explainer preview, knowledge-check sample.
- **Verified Vault:** academic document list, verification states, recruiter-access consent toggle.
- **Find opportunities:** searchable role list and match scores.
- **Other areas:** scaffolded workspace states ready for backend integration.

## 10. Responsive behavior

- `lg` and above: fixed 240px sidebar.
- Below `lg`: sidebar hidden by default and opened as an accessible overlay drawer.
- Below `md`: action cards, KPI cards, analytics, and workspace columns collapse to single-column layouts as needed.
- Header utilities remain compact on mobile.

## 11. Interaction and implementation notes

The current build is a frontend prototype. Portal switching, sidebar navigation, mobile drawer, timeframe filters, search, consent toggle, sample document selection, and sample video controls are client-side demo interactions. Authentication, Supabase data, secure file storage, AI video generation, real job matching, WebRTC interviews, and MediaPipe proctoring are not connected and require backend services.
