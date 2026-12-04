# PlanPlayground (CUHK-SZ) — Final Application

**CSC4130 Human-Machine Interaction · Undergraduate Team 4 · Final Project**

PlanPlayground is a desktop web application that helps CUHK-SZ undergraduates **discover courses, preview sections on their real weekly timetable, resolve overlaps with locked compulsory classes, compare schedules side by side, track 4-year graduation progress, and hand off their final selection to CUHK-SZ SIS**. PlanPlayground is strictly a planning tool and never submits real SIS registrations.

---

## 1. Access and Setup

### Live Deployment
Visit **[https://planplayground.vercel.app](https://planplayground.vercel.app)** in a desktop browser (Chrome, Edge, or Safari). No login is required; the demo session starts signed in as a CUHK-SZ undergraduate (`Fall 2026`).

### Prerequisites
- [Node.js](https://nodejs.org/) 24+ and npm.

### Run Locally from Source
```bash
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in a desktop browser (Chrome, Edge, or Safari). No external login or backend service is required; the demo session starts signed in as a CUHK-SZ undergraduate (`Fall 2026`).

### Useful Scripts
| Command | Purpose |
|---|---|
| `npm run dev` | Start Next.js development server on `http://localhost:3000` |
| `npm run build` | Build production bundle |
| `npm run start` | Serve production build locally |
| `npm test` | Run data-alignment and scheduling-conflict unit tests |
| `npm run check` | Run ESLint, TypeScript strict check, unit tests, and production build |
| `npm run generate:data` | Deterministically regenerate `catalog-data.json` and `analytics-data.json` |

### AI Course Search (OpenRouter)
To enable **AI Search (Beta)** in `/catalog`, copy `.env.example` to `.env.local` and set your [OpenRouter](https://openrouter.ai/keys) API key:
```bash
OPENROUTER_API_KEY=sk-or-v1-...
OPENROUTER_MODEL=openai/gpt-4o-mini
```
Restart `npm run dev` after updating `.env.local`.

### Deployment (Vercel)
This directory is linked to `mason17/planplayground` on Vercel (`Next.js` preset, production OpenRouter env vars configured). To publish updates to [https://planplayground.vercel.app](https://planplayground.vercel.app):
```bash
vercel --prod
```

### Resetting Sample Data
Saved schedules, history, bookmarks, alerts, and GradTrak progress persist in `localStorage` (`pp-*` keys). To restore the clean Fall 2026 starting state at any time, click **?** (or press `?`) in the top navigation bar and choose **Reset sample data** (also available under the **CUHK-SZ** account menu).

---

## 2. Target Device

- **Primary platform:** Desktop or laptop web browser (current Chrome, Edge, or Safari).
- **Recommended viewport:** Designed for `1440 × 900`, responsive down to `1280 px` width (with compact drawer fallback on narrower viewports).

---

## 3. Context of Use

- **Target users:** CUHK-SZ undergraduates who have fixed/compulsory classes that cannot move and need to fit elective or required sections around them before their SIS registration window opens.
- **When & where:** On a laptop prior to Phase 1 / General Round / Add-Drop registration windows, typically once or twice per semester.
- **What users can accomplish:**
  1. Explore CUHK-SZ courses with multi-criteria filtering, historical grade distributions, enrollment trends, and campus building hover maps (**Catalog**, **Grades**, **Enrollment**).
  2. Preview sections on their real weekly timetable as dashed ghost blocks without modifying their plan (**Task 1**).
  3. Protect compulsory classes with **Lock**, immediately see why conflicting sections overlap, inspect eligible alternatives with free-time trade-off summaries, and inspect waitlist release rules (**Task 2**).
  4. Compare two candidate weeks side by side with explicit difference summaries and no pre-selected default, accept a plan with 10-second **Undo** and **Restore**, export `.ics`, and step through the **Ready for SIS** handoff checklist (**Task 3**).
  5. Track 120-unit University Core, School Package, and Major degree progress across 4 years (**GradTrak**).

---

## 4. Operating Instructions

The default starting plan (**Fall 2026 · My Plan**) contains 5 existing classes (`CSC 4130`, **`CSC 3170 [Locked]`**, `ENG 2001`, `CEC 3000`, `GEA 2000`) plus two pre-saved comparison options (`Option 1 · CSC 3150 #A` and `Option 2 · CSC 3150 #B`).

### Task 1 — Preview a Section Without Changing Your Plan
1. Click **Scheduler** in the top navigation bar and open **Fall 2026 · My Plan** (use **Setup** next to `Fall 2026` at any time to adjust your term, imported base classes, and `Locked` compulsory slots).
2. Click **Add class** in the left sidebar and search `CSC 3150`.
3. Hover or click **CSC 3150 #A** — its meetings appear on the weekly timetable as dashed **Preview** blocks with a top preview status bar (`not in your plan`) and a one-time dismissible preview tip (`Got it`).
4. Click **CSC 3150 #A** again, click **×**, or press `Esc` to dismiss the preview with your plan untouched (or click **Use this section** to open the **Review** confirmation dialog before modifying your plan).

### Task 2 — Resolve an Overlap with a Locked Compulsory Class
1. In **Add class**, notice **CSC 3150 #C** displays a pre-click badge: **Overlaps CSC 3170 (Mon)**.
2. Click **CSC 3150 #C** to preview it — the grid highlights the red overlap ring with locked **CSC 3170**, and **Use this section** is disabled with an explicit explanation.
3. Click **Find alternative sections** to open the right-hand Alternatives Drawer while keeping the weekly grid visible.
4. Hover over **Section A**, **Section B**, or **Section D** to ghost-preview each option and compare their free-time trade-offs (e.g., *Keeps Fri morning free*). Inspect the **Excluded sections** group to view **Section E**'s simulated waitlist queue and test **Simulate 1 dropped seat** (undoable via the 10-second toast).
5. Click **Use this section** on an eligible section, review the summary, and click **Accept and update plan**. Test **Undo** in the 10-second toast, or click **Restore** in the sidebar context bar.

### Task 3 — Compare Options & Hand Off to CUHK-SZ SIS
1. From the Schedule Editor header, click **Compare**.
2. In the right pane dropdown, select **Option 1 · CSC 3150 #A** (or **Option 2 · CSC 3150 #B**). Inspect the explicit `Frees / Unique / Overlaps` comparison summary beneath each header.
3. Notice neither option is pre-selected by default. Click **Choose this option** on your preferred week, then click **Review ...** → **Accept and update plan**.
4. Back in the editor, click **Ready for SIS** in the top-right header to inspect the registration window (`2026.11.18 09:00 – 2026.11.25 17:00`), seat-urgency warnings (`≤ 3` seats left), **Copy list**, **Export `.ics`**, **Print**, or click **Open Simulated SIS** (`/sis`) to walk through the simulated enrollment cart.

### Exploring the Full Platform
- **Catalog (`/catalog`)**: Search (`/`), use **AI Search (Beta)**, filter by Department, Requirement, Level, Units, Days, or Time; hover building names for the CUHK-SZ campus mini-map; see real-time locked-class overlap badges and simulated **Course Ratings** on course detail pages.
- **GradTrak (`/gradtrak/dashboard`)**: Manage 4-year semester blocks, custom labels, and track 120-unit CUHK-SZ University Core, School Package, and Major requirements.
- **Grades (`/grades`)** & **Enrollment (`/enrollment`)**: Compare historical GPA distributions and SIS registration phase curves across up to 4 CUHK-SZ courses simultaneously.

### Keyboard Shortcuts
| Key | Action |
|---|---|
| `?` | Open Help & State Glossary modal |
| `/` | Focus Catalog search input |
| `Esc` | Close active preview, drawer, or modal (in Review dialogs, returns Back) |
| `Tab` / `Enter` | Navigate and activate controls |

---

## 5. Limitations

- **Simulated data only:** Course enrollments, remaining seats, waitlist queues, historical grade distributions, and the `/sis` enrollment portal use synthetic CUHK-SZ sample data; no live connection to university SIS exists.
- **Local browser storage:** All edits are persisted in the current browser's `localStorage` without a cloud database or university SSO authentication.
- **English UI & desktop focus:** The interface is English-only (matching CUHK-SZ English-medium instruction and course documentation) and optimized for desktop screens (`≥ 1280 px`).
