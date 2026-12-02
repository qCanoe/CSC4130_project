# PlanPlayground: final application

CSC4130 Human-Machine Interaction · Final Project · Undergraduate Team 4

PlanPlayground is a desktop web tool for **planning** a course section on your own weekly timetable before **registering** for it in the university's Student Information System (SIS). It never registers anything.

> **Status (30 Nov 2026):** scaffold. This build is the Assignment 2 V4 prototype ported to Vite + TypeScript, with no behaviour changes. Final-project features and fixes are tracked in the [Part 1 plan](#development-plan).

| | |
|---|---|
| Live application | _TODO: add the deployed URL_ |
| Offline copy | `dist-single/index.html` (build it with `npm run build:single`) |
| Source | this folder (`app/`) |

---

## 1. Access and setup

### Option A: use the live link (recommended for reviewers)

Open the live application link above in Chrome, Edge or Safari. No account or install is needed.

### Option B: run from source

Requires [Node.js](https://nodejs.org/) 20 or later.

```bash
npm install
npm run dev          # http://localhost:5174
```

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload on port 5174 |
| `npm test` | Unit tests (scheduling logic) and an end-to-end smoke test of Task 2 |
| `npm run typecheck` | TypeScript strict type check |
| `npm run build` | Production build in `dist/` for static hosting |
| `npm run build:single` | One self-contained `dist-single/index.html` that opens without a server |
| `npm run preview` | Serve the production build locally |

### Starting from a clean state

Saved options and plan changes are kept in this browser's `localStorage` (key `planplayground-v4-courses`). To start again from the sample data, open **Help** (the **?** button, or press `?`) and choose **Reset sample data**.

## 2. Target device

- **Desktop or laptop browser:** a current Chrome, Edge or Safari.
- **Window:** designed at 1440 × 900. The minimum supported width is 1280 px.
- Phones and tablets are not supported.

## 3. Context of use

- **Who:** CUHK-SZ undergraduates who have compulsory classes that cannot move and need to fit other courses around them.
- **When and where:** on a laptop before the registration window opens, usually once or twice a term, when deciding which section of a course to take.
- **What they can do:** preview a section on their real week, see which sections overlap a locked class and why, see what each alternative costs in free time, save and compare up to three options, accept one into a planning timetable (with undo), and leave knowing the remaining steps for registration in SIS.

## 4. Operating instructions

_TODO: update for the final feature set. The three V4 task flows below are fully supported._

All three tasks use **CSC3150 Operating Systems**, planned next to the locked **CSC3170 Database System**.

**Task 1: preview a section, then leave the timetable unchanged.** In **Course workspace**, click **Section A**. Its meetings appear as dashed **Preview** blocks. Click it again, press `Esc`, or choose **Close preview**.

**Task 2: resolve an overlap with a locked class.** Click **Section C** (it already shows an "Overlaps CSC3170" badge). Choose **Find alternative sections**, then hover over an alternative to see it on the timetable. Choose **Compare**, then **Use this section**, then **Accept and update plan**. Undo it from the toast, or later with **Restore** in the right panel.

**Task 3: compare two weeks and choose one.** Preview Section A and choose **Save as option**, then do the same for Section B. Open **Options**, tick both, and choose **Compare 2 options**. Choose one, review it and accept it. The right panel then lists what remains: register in SIS (**Open SIS** opens a simulated page).

### Keyboard

| Key | Action |
|---|---|
| `Tab` | Move between controls |
| `Enter` | Preview a section; press again to close |
| `↑` `↓` | Move between sections or alternatives |
| `←` `→` | Move between course chips |
| `Esc` | Close the open panel or dialog (in the review dialog it means Back) |
| `/` | Search courses |
| `?` | Open help |

---

## 5. Project structure

```
app/
├── index.html              Page shell and the inline SVG icon sprite
├── src/
│   ├── main.ts             Entry: installs events and tooltips, first render
│   ├── styles.css          Design tokens (CSS custom properties) and all component styles
│   ├── data/catalog.ts     Sample catalogue, the student's fixed week, SIS window (simulated data)
│   ├── logic/schedule.ts   Pure scheduling logic: overlaps, eligibility, free half-days
│   ├── state/store.ts      State shape, defaults, localStorage load and save
│   ├── actions.ts          Every state change, as a named action (preview, save, accept, undo …)
│   ├── events.ts           Event delegation for data-act / data-change / data-input / data-hover
│   └── ui/
│       ├── render.ts       Renders header, main view and overlays; focus return
│       ├── morph.ts        Patches the DOM in place so focus, scroll and transitions survive renders
│       ├── helpers.ts      Formatting helpers, plus the logic bound to the live plan
│       ├── toast.ts        Toast with pause-on-hover and Undo
│       ├── tooltip.ts      Shared tooltip for [data-tip]
│       └── views/          workspace.ts, options.ts (Options and Compare), overlays.ts
├── tests/
│   ├── schedule.test.ts    Unit tests for the scheduling logic
│   └── app.test.ts         Boots the app in jsdom and walks Task 2 end to end
└── vite.config.ts          Build config: hosted build and single-file build
```

### How it works

- **One state object** (`state/store.ts`), changed only through the actions in `actions.ts`. After each action the state is saved and the UI re-renders.
- **Rendering** builds HTML strings per view and patches them into the page with `ui/morph.ts`, matching elements by `data-k` / `data-fid`, so unchanged elements keep focus and animations.
- **Scheduling logic** (`logic/schedule.ts`) is pure and takes the plan as an argument. Overlap detection, eligibility, cost lines and the free-time strip are computed, not hand-written.
- **Data is simulated.** There is no backend and no SIS connection. **Open SIS** opens a page that is clearly labelled "Simulated SIS".

## Development plan

Part 1 of the final project. The detailed plan, with owners and dates, is in `../Team process/`.

- [ ] Fix the open items from the V4 verification record (wording, focus return, screen-reader table, `aria-describedby`)
- [ ] Rename options (C11) and a richer waitlist state (C25 / C31)
- [ ] First-run setup: choose term and load current classes
- [ ] Plan any catalogue course, not only CSC3150
- [ ] "Ready for SIS" summary with export
- [ ] Deploy and add the live link above
- [ ] Usability test, axe scan and NVDA pass, then refine
- [ ] Update sections 4 and 6 of this README

## 6. Limitations

_TODO: carry forward from V4 and update._ Sample data only; nothing is registered; data lives in one browser's `localStorage`; desktop only; English only.
