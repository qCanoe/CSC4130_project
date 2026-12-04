# PlanPlayground (CUHK-SZ)

**CSC4130 Human-Machine Interaction · Undergraduate Team 4**

**Live Demo:** [planplayground.vercel.app](https://planplayground.vercel.app)

**PlanPlayground** is a desktop web application that helps CUHK-SZ undergraduates *plan* course sections on their real weekly timetable before *registering* in the Student Information System (SIS). It previews sections without altering the current schedule, explains overlaps with locked compulsory classes, compares candidate weeks side by side, tracks 4-year graduation progress, and guides the final SIS registration handoff. PlanPlayground is strictly a planning tool and never submits real SIS registrations.

---

## Key Features (Final Application)

- **Course Catalog & AI Search (`/catalog`)**: Multi-criteria filtering (department, requirement, level, units, days, time), campus building hover maps, real-time locked-class overlap badges, simulated **Course Ratings**, and OpenRouter-powered **AI Course Search (Beta)** (`/api/ai-search`).
- **Conflict-Aware Weekly Scheduler (`/schedules`)**: Ghost-preview sections before committing, protect compulsory courses with **Lock**, inspect eligible alternatives with free-time trade-off summaries, and simulate waitlist seat releases with 10-second **Undo / Restore**.
- **Side-by-Side Plan Comparison (`/schedules/[scheduleId]/compare`)**: Compare candidate timetables with explicit `Frees / Unique / Overlaps` summaries and no pre-selected default.
- **Grades & Enrollment Analytics (`/grades`, `/enrollment`)**: Compare historical GPA distributions and SIS registration phase curves across up to 4 courses simultaneously.
- **4-Year Degree Tracker (`/gradtrak`)**: Plan semester blocks and track 120-unit University Core, School Package, and Major requirements.
- **SIS Handoff (`/sis`)**: Registration window reminders, seat-urgency warnings, `.ics` calendar export, copyable course list, and a simulated SIS enrollment walkthrough.

---

## Quick Start

### Option 1: Try Online
Open [https://planplayground.vercel.app](https://planplayground.vercel.app) in a desktop browser (Chrome, Edge, or Safari; recommended width `≥ 1280 px`).

### Option 2: Run the Final Application Locally

Requires **Node.js 24+** and **npm**.

```bash
cd CSC4130-Team4-Final/app
npm install
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000). The demo starts signed in with a sample CUHK-SZ `Fall 2026` plan persisted in `localStorage`.

> [!TIP]
> To enable **AI Course Search (Beta)** locally, copy `CSC4130-Team4-Final/app/.env.example` to `.env.local` and set `OPENROUTER_API_KEY` (and optionally `OPENROUTER_MODEL`). See [CSC4130-Team4-Final/app/README.md](CSC4130-Team4-Final/app/README.md) for full operating instructions, keyboard shortcuts, and scripts.

<details>
<summary>Run the archived Assignment 2 V4 HTML prototype</summary>

The Assignment 2 hi-fi prototype is a self-contained HTML file with no dependencies:

```bash
npx http-server "CSC4130-Team4-Assignment2/Phase 4 - High-Fidelity Prototype" -p 5174 -c-1
```

Then visit `http://localhost:5174/PlanPlayground-V4.html`.

</details>

---

## Design Journey at a Glance

| Stage | Directory | Deliverable |
| --- | --- | --- |
| Needfinding | `CSC4130-Team4-Assignment1/` | 8 semi-structured interviews on SIS registration; notes, ASR transcripts, consolidated master |
| Ideation & Lo-Fi | `CSC4130-Team4-Assignment2/Phase1/` | Two sketched concepts and paper-prototype test sessions |
| Mid-Fi Prototype | `CSC4130-Team4-Assignment2/Phase 2*` | Figma V2 → V3 (plus HTML V3) with evaluator briefs |
| Heuristic Evaluation | `CSC4130-Team4-Assignment2/Phase 3 - Heuristic Evaluation/` | Individual and consolidated violation workbook |
| Hi-Fi Prototype | `CSC4130-Team4-Assignment2/Phase 4 - High-Fidelity Prototype/` | Coded V4 HTML prototype, verification record, demo video |
| Final Project | `CSC4130-Team4-Final/` | Full Next.js application (live on Vercel), usability testing, final report, and presentation |

---

## Project Structure

```text
CSC4130_project/
├── README.md                          ← Repository overview
├── 4130_final.pdf                     Final project brief (due 18 Dec 2026)
│
├── CSC4130-Team4-Final/               Final project
│   ├── README.md                      Deliverables checklist & quick start
│   ├── app/                           Functional app: Next.js 16 + TypeScript + Tailwind CSS
│   │   ├── src/app/                   App Router pages & /api/ai-search
│   │   ├── src/components/            UI & domain components
│   │   ├── src/lib/berkeleytime/      CUHK-SZ catalog/analytics data & planning logic
│   │   └── scripts/                   Data generator & unit tests
│   ├── Team process/                  Part 1 development plan & weekly log
│   ├── Testing/                       Usability and accessibility testing
│   ├── Report/                        Final report (ACM format)
│   └── Presentation/                  Final presentation slides
│
├── CSC4130-Team4-Assignment1/         Assignment 1: needfinding
│   ├── Interview Plan.md              Research objectives, method, question guide
│   ├── SIS-Interview-Master-P01-P08-2026-10-14.{md,docx}
│   ├── Interview Consent Form/        Signed consent forms (P01–P03, P06–P08)
│   ├── Interview Note/                Per-participant notes & ASR transcripts
│   └── Interview Record/              Raw audio/video recordings
│
└── CSC4130-Team4-Assignment2/         Assignment 2: ideation → hi-fi prototype
    ├── Team process index.md          Weekly timeline and evidence
    ├── Phase1/                        Concept sketches & paper prototype recordings
    ├── Phase 2 - Team Process and Phase 3 Handoff/
    ├── Phase 2 V3 - Phase 3 Evaluation/
    ├── Phase 3 - Heuristic Evaluation/
    ├── Phase 4 - High-Fidelity Prototype/
    └── Final submission/              Submitted report and zip
```

---

## Notes

> [!NOTE]
> - Course enrollments, remaining seats, waitlist queues, grade distributions, course ratings, and SIS checkout flows use simulated CUHK-SZ sample data.
> - Interview recordings, transcripts, and consent forms in `CSC4130-Team4-Assignment1/` contain participant data and should stay strictly within the team and course submission.
