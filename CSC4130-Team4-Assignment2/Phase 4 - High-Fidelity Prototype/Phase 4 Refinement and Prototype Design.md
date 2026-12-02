# Phase 4 refinement and high-fidelity prototype design

CSC4130 Human-Machine Interaction / Team 4 · Phase 4 preparation

| | |
|---|---|
| Product | PlanPlayground: a desktop web app for planning a course section around locked compulsory classes before registering in SIS |
| Starting point | PlanPlayground V3 (31 Figma states, exported HTML) |
| Inputs | `Phase 3 - Heuristic Evaluation/undergraduate-team4-assignment2-violation.xlsx` (31 consolidated violations), `Phase 3 Meeting.md`, `Phase 3 Discussion Record.md` |
| Output | PlanPlayground V4: a coded, interactive hi-fi prototype, plus an updated Figma design file |
| Team | Eric (wording, visual design, Figma V4), Mason (state, flow, recovery), Zhang (guidance, accessibility, inclusion) |

**Contents**

1. What Phase 4 must achieve
2. Decisions for every violation
3. Refined interaction model
4. Screen specification
5. Refined task flows
6. Visual design system
7. Accessibility specification
8. Prototype build approach
9. Verification plan
10. Demo video plan
11. Known limitations
12. Schedule and owners

---

## 1. What Phase 4 must achieve

The assignment asks Phase 4 to:

- fix all major heuristic violations, and justify any violation the team decides to leave;
- implement the three user task flows;
- respect the target platform (desktop browser at 1440 × 900);
- apply consistent visual design;
- be far more functional than the mid-fi prototype;
- simulate the real experience with hard-coded data.

**The main limitation of V3** is that it is 31 static screens joined by click targets. A student can only follow the scripted paths. State is not remembered between screens, which directly caused three of the six major violations:

- C01: the accepted plan disappears from the workspace;
- C02: the Snapshots tab shows a trial that was never started;
- C08: an accepted plan cannot be undone.

**V4 is therefore a coded prototype with real state.** Any section can be previewed, saved as an option or put into the plan. Options persist. Acceptance can be undone. The same design is mirrored in Figma V4 for the design link the report requires.

### Design goals carried from Assignment 1 and Phase 1

| Goal | Evidence | How V4 keeps it |
|---|---|---|
| See an option on the real week before committing | P03 rebuilt the weekly timetable on paper | Ghost preview on the full timetable, unchanged from V3 |
| Find alternatives without repeated searching | P05 searched again and again for alternatives | Alternatives drawer with eligibility and a cost line on each card |
| Schedule compulsory classes first, then fit the rest | P07 placed compulsory classes first | Locked classes, conflicts named by course and time |
| Separate planning from registration | Concept 2, sketch 5 ("submitted" vs "registered") | Header label, review dialog and a Next steps card toward SIS |

---

## 2. Decisions for every violation

### 2.1 Priority rule

- **P0: the six major violations (severity 3).** All will be fixed, as agreed at the Phase 3 meeting.
- **P1: minor violations on the same screens as a P0 fix.** Fixed in the same pass, because the screen is being rebuilt anyway. This set includes the five agreed at the meeting (C13, C16, C18, C28, C29).
- **P2: other minor and cosmetic violations.** Planned as fixes. Most come free with the coded build. Any that slip will be listed in the report with a reason.
- **Partly fixed.** Used only where the full fix needs real university data that a prototype cannot have. The reason is stated.

**Result: 29 of 31 violations are planned as full fixes, 2 as partial fixes, and none are ignored.**

### 2.2 Decision table

| ID | Heuristic | Sev | Task | V4 change | Priority | Decision |
|---|---|---|---|---|---|---|
| C01 | H1 | 3 | Complex | The accepted section stays in the workspace as an "In my plan" block. A status line under the title reads "Plan updated 2026.11.07 · CSC3150 A". | P0 | Fix |
| C02 | H1 | 3 | All | "Snapshots" becomes the **Options** page: a plain list. With no options, it shows an empty state that explains how to save one. | P0 | Fix |
| C03 | H1 | 2 | Moderate | While a preview is open, a slim status bar above the timetable reads "Previewing CSC3150 D · not in your plan" with Save / Use / Close. | P1 | Fix |
| C04 | H1 | 2 | All | The degree bar shows "1 completed · 1 planned". The planned segment is highlighted while a counting section is previewed. | P2 | Fix |
| C05 | H2 | 3 | All | Three states only: **Preview → Saved option → In my plan**. Options are named by content ("Option 1 · Section A"), never by a bare letter. | P0 | Fix |
| C06 | H2 | 2 | Extra | Search and the locked view show the course code with its full title, plus a separate "Locked" badge. | P2 | Fix |
| C07 | H2 | 2 | All | The header label "SIS" becomes "Planning tool · not registration". SIS is reached only through an "Open SIS" button. | P1 | Fix |
| C08 | H3 | 3 | Complex | After accepting, an Undo toast shows for 10 s. Plan history keeps the previous plan, with a "Restore" button. | P0 | Fix |
| C09 | H3 | 2 | Moderate | The swap dialog gets a close (×) button, Esc support and "Back to alternatives". | P1 | Fix |
| C10 | H3 | 1 | Simple | Clicking the selected section again closes the preview. | P2 | Fix |
| C11 | H3 | 2 | Complex | Option cards can be opened on the timetable, replaced with the current preview, or deleted (with an undo toast). | P1 | Fix (rename deferred) |
| C12 | H4 | 3 | Simple | Every preview and swap offers the same two actions: **Save as option** (stays in the workspace and adds to Options) and **Use this section** (opens the review). | P0 | Fix |
| C13 | H4 | 2 | Moderate | One label per state on every screen: "Locked", "Preview", "In my plan". | P1 | Fix |
| C14 | H4 | 1 | Complex | The updated plan always appears in Course workspace, and dialogs always sit over the workspace. | P2 | Fix |
| C15 | H5 | 2 | Simple | The section list shows "Overlaps CSC3170 (Mon)" and "Full" badges before anything is clicked. | P1 | Fix |
| C16 | H5 | 2 | Complex | Compare opens with nothing selected. The primary button reads "Choose an option" and is disabled until one is picked. | P1 | Fix |
| C17 | H5 | 2 | Moderate | When 3 or fewer seats are left, review and Next steps show "Only 2 seats left: register in SIS soon". | P1 | Fix |
| C18 | H6 | 2 | All | The legend is generated from the block styles currently on the grid. | P1 | Fix |
| C19 | H6 | 2 | Moderate | Each alternative card shows a cost line ("Keeps Fri morning free · uses Tue/Thu 13:30"). Hovering or focusing a card ghosts it on the visible timetable. | P1 | Fix |
| C20 | H6 | 2 | Complex | Compare prints times inside blocks and lists every difference ("Frees … / Uses …") under each week. | P1 | Fix |
| C21 | H7 | 2 | Complex | Any section can be saved as an option, in any order, up to three options. | P0 (with C12) | Fix |
| C22 | H7 | 1 | All | Esc and backdrop click close drawers and dialogs. On the accept dialog, Esc means Back. | P2 | Fix |
| C23 | H8 | 1 | All | The degree block collapses to one line and expands on click. | P2 | Fix (with C04) |
| C24 | H9 | 2 | Moderate | Overlapping meetings are drawn as two stacked full-width blocks with a red outline and a callout "Overlap 10:30–11:50". | P1 | Fix |
| C25 | H9 | 1 | Extra | The full section links straight to the alternatives drawer. | P2 | Partly fixed: live waitlist data is not available to a prototype. |
| C26 | H10 | 2 | All | A "?" button in the header opens a help panel: three steps, a glossary of the three states, keyboard tips. A one-time tip appears on the first preview. | P2 | Fix |
| C27 | H10 | 3 | Complex | A Next steps card: 1) Register CSC3150 A in SIS [Open SIS] · 2) registration window and deadline · 3) seats left. | P0 | Fix |
| C28 | H11 | 2 | All | Minimum sizes: 12 px for tags and labels, 14 px for body text. Mini-grids get taller. | P1 | Fix |
| C29 | H11 | 2 | All | Preview blocks use a dashed outline and the word "Preview". "In my plan" blocks get a check icon. Section accent colours are removed. | P1 | Fix |
| C30 | H11 | 2 | Extra | The timetable becomes a semantic table with labelled cells. State changes are announced through an aria-live region. | P1 | Fix (remaining limits go in the README) |
| C31 | H12 | 2 | Moderate | Excluded full sections explain how seats are released and show the student's registration window (sample data). | P2 | Partly fixed: real waitlist and priority data is not available. |

### 2.3 Why two violations are only partly fixed

- **C25 and C31** need live information from SIS: waitlist position, seat release rules and each student's registration window.
  - The prototype shows a realistic hard-coded example and explains the rule in plain language. This removes the "silent exclusion" problem.
  - It cannot show the student's real position.
  - Both items are recorded as limitations in the README.

---

## 3. Refined interaction model

### 3.1 One state model (fixes C05, C12, C13, C21)

| State | What it means | Where it appears | Block style |
|---|---|---|---|
| **Preview** | The student is looking at a section on the week. Nothing is saved. | Timetable, status bar, right panel | Dashed outline, white fill, "Preview" tag |
| **Saved option** | A complete week the student wants to keep for comparison. | Options page and compare | Shown inside option cards and compare grids |
| **In my plan** | The section is in the planning timetable. Registration in SIS is still needed. | Timetable, Next steps card | Solid, check icon, "In my plan" tag |

Fixed context states:

- **Locked**: compulsory, and cannot be moved here. Solid navy with a lock icon.
- **Planned**: existing classes. Solid grey.
- **Overlap**: a red outline and a callout, shown only together with a preview.

Removed words: trial, keep trial, kept, snapshot, Plan A/B, restore (as a way back).

```mermaid
stateDiagram-v2
    [*] --> Workspace
    Workspace --> Preview: click section
    Preview --> Workspace: Close / Esc / click section again
    Preview --> Preview: click another section
    Preview --> SavedOption: Save as option
    SavedOption --> Workspace: stays in workspace (toast)
    Preview --> Alternatives: Find alternatives (if overlap)
    Alternatives --> Swap: Compare with current
    Swap --> Alternatives: Back to alternatives
    Swap --> SavedOption: Save as option
    Swap --> Review: Use this section
    Preview --> Review: Use this section
    Options --> Compare: choose 2 options
    Compare --> Review: Choose this option
    Review --> Swap: Back
    Review --> InMyPlan: Accept and update plan
    InMyPlan --> Workspace: Undo (10 s) / Restore previous plan
```

### 3.2 Global rules

1. **Two actions, always the same.** "Save as option" never leaves the current page. "Use this section" always opens the review dialog. (C12, C21)
2. **Nothing changes the plan except "Accept and update plan".** Every other action is reversible without confirmation. (H3, H5)
3. **Every commit can be undone.** This covers accepting (toast plus plan history) and deleting an option (toast). (C08, C11)
4. **One way out of every overlay.** Every drawer and dialog has ×, Esc, a backdrop click and a labelled back action. (C09, C22)
5. **Planning is never mistaken for registration.** The header, review dialog and Next steps card all state that SIS registration is a separate step. (C07, C27)

---

## 4. Screen specification

All screens are 1440 × 900 with a minimum supported width of 1280 px. The three-column workspace from V3 is kept:

- left: course and sections (320 px);
- centre: weekly timetable (flexible);
- right: decision panel (320 px).

### S1 Course workspace (default)

- **Header:** logo · "Planning tool · not registration" (C07) · tabs: Course workspace / Options (n) · term "Fall 2026" · "?" help (C26).
- **Left column:** search field and course header (code and title).
  - Section cards show days and times, seats, and badges before any click (C15).
  - Badges: "Overlaps CSC3170 · Mon" (red outline icon) and "Full" (grey, struck seat count).
- **Centre:** the timetable is a semantic table (C30). Times appear inside every block. A dynamic legend sits above the grid (C18).
- **Right column:**
  - collapsed degree line: "Systems elective · 1 completed · 1 planned ▸" (C04, C23);
  - the decision panel, which shows "Choose a section to preview it" when idle.
- **Status line under the page title** (only after a plan change): "Plan updated 2026.11.07 · CSC3150 A" (C01).

### S2 Preview

- **Trigger:** click a section card or press Enter on it. Clicking it again closes the preview (C10).
- **Timetable:** the section's meetings appear as dashed "Preview" blocks.
- **Status bar above the grid** (C03): "Previewing CSC3150 · Section A · not in your plan" with [Save as option] [Use this section] [×].
- **Right panel:**
  - section, days and times, seats (with a warning at ≤ 3, C17);
  - eligibility line: "Prerequisite met · no overlaps";
  - **cost line**: "Uses Tue/Thu 13:30–14:50 · Keeps Fri morning free".
- **Actions:** primary "Use this section", secondary "Save as option", text button "Close preview".

### S3 Preview with overlap

- **Timetable:** the overlapping meetings are drawn as stacked full-width blocks with a red outline and the callout "Overlap 10:30–11:50 with CSC3170 (Locked)" (C24).
- **Right panel:** the heading "Overlaps a locked class" and the plain-language cause: "Section C and CSC3170 both meet on Monday 10:30–11:50. CSC3170 is locked, so choose another CSC3150 section."
- **Actions:** primary "Find alternative sections". "Use this section" is disabled, with the reason given in text (H5).

### S4 Alternatives drawer

- **Layout:** slides in from the right and covers only the right column and part of the grid. Monday to Thursday stay visible (C19).
- **Header:** "3 sections fit your week" with "Prerequisite met for all · CSC3150 not yet completed".
- **Eligible cards** (one per section):
  - days and times, seats, "No overlap";
  - a **cost line** (C19), e.g. A: "Uses Tue/Thu afternoon · Fri morning stays free"; B: "Uses Wed/Fri 10:30 · Thu afternoon stays free"; D: "Uses Tue/Fri 09:00 · Fri morning taken";
  - hovering or focusing a card ghosts it on the visible timetable;
  - action: "Compare with current".
- **Excluded group:**
  - C: "Overlaps locked CSC3170 · Mon 10:30–11:50";
  - E: "Full · 0 seats. Seats released by students who drop are offered first to the waitlist; your registration window opens 2026.11.18 09:00 (sample)" (C31, C25).
- **Exits:** ×, Esc, backdrop click.

### S5 Swap dialog (before / after)

- **Title:** "Replace Section C with Section A?"
- **Content:** two mini weeks (Before / After). Times are inside the blocks, the minimum text size is 12 px, and rows are 1-hour (C28, C20).
- **Gain / Give up / Eligibility rows** are kept from V3, because no violation was raised against them in Phase 3.
- **Actions:** "Back to alternatives" (text) · "Save as option" (secondary) · "Use this section" (primary). There is also a × button, and Esc works (C09, C12).

### S6 Options page (replaces Snapshots)

- **Empty state** (C02): "No saved options yet. Preview a section and choose Save as option to keep it for comparison."
- **Option cards** (up to 3):
  - name "Option 1 · Section A", days and times, a one-line summary ("Fri morning free"), seats, saved time;
  - a card menu with Open on timetable · Replace with current preview · Delete (C11);
  - deleting shows a 10 s undo toast.
- **Compare:** tick two cards, then "Compare 2 options". The button stays disabled until exactly two are ticked.

### S7 Compare options

- Two weeks side by side, with times printed inside the highlighted blocks (C20).
- Under each week: "Frees: Fri 09:00–12:00 · Uses: Tue/Thu 13:30–14:50 · Seats: 6".
- **No default selection** (C16). Each column has a "Choose this option" radio-style button. The primary button reads "Choose an option" (disabled) until a choice is made, then becomes "Review Option 1".
- The legend uses neutral highlight plus labels, not per-section hues (C29).

### S8 Review dialog

- **Title:** "Update your plan with CSC3150 · Section A?"
- **Content:**
  - the resulting course list (6 courses), with the changed row highlighted and labelled "New";
  - the seats warning if ≤ 3 (C17);
  - the info box "This updates your planning timetable only. You still need to register in SIS."
- **Actions:** "Back" · "Accept and update plan". Esc means Back.

### S9 Plan updated

The student returns to **Course workspace** (C14) and sees:

- an **Undo toast** for 10 s: "Plan updated · Undo" (C08);
- the section shown as **In my plan** (solid, check icon) (C01, C29);
- the status line under the title;
- the right panel replaced by the **Next steps** card (C27):
  1. **Register CSC3150 · Section A in SIS**, with an [Open SIS] button that opens a mock SIS page in a new tab;
  2. **Registration window:** opens 2026.11.18 09:00, closes 2026.11.25 17:00 (sample data);
  3. **Seats:** "6 seats left" (or the ≤ 3 warning).
- A "Plan history" link opens a small list ("Before 2026.11.07 update · Restore").

### S10 Help panel

- **Trigger:** "?" in the header, or the Shift+/ shortcut.
- **Contents:**
  - three steps: Preview a section → Save options or use one → Accept, then register in SIS;
  - a glossary of the three states with their block styles;
  - keyboard tips.
- **One-time tip:** on the first preview, a dismissible coach-mark points to the status bar (C26).

### S11 Search and course detail

- **Search:** a sample catalogue of 4 courses with full titles. Typing filters the list (still hard-coded data, but real filtering, unlike V3).
- **Locked course view:** "CSC3170 · full course title" with a "Locked" badge and the line "Compulsory in your study plan. Change it with your advisor, not here." (C06)

---

## 5. Refined task flows

### Task 1 (Simple): preview section A, then leave the timetable unchanged

| Step | User action | System response |
|---|---|---|
| 1 | Click "Section A" | Dashed Preview blocks on Tue/Thu 13:30–14:50; status bar and right panel show times, seats and the cost line |
| 2 | Read the times | "Uses Tue/Thu 13:30–14:50 · Fri morning stays free" |
| 3 | Click "Section A" again, or press Esc, or click "Close preview" | Preview removed; the panel says "Your timetable is unchanged" (H1) |

**End state:** the original timetable. Success is visible because no Preview block remains.

The V3 problem of being sent to another tab by "Keep trial" (C12) is gone: "Save as option" stays on the page.

### Task 2 (Moderate): section C overlaps locked CSC3170; find a workable section, its cost, and how to reverse

| Step | User action | System response |
|---|---|---|
| 1 | See the "Overlaps CSC3170 · Mon" badge on section C (C15) and click it | Overlap drawn as stacked blocks with a callout (C24); panel explains the cause |
| 2 | Click "Find alternative sections" | Drawer: A, B and D eligible, each with a cost line; C and E excluded with reasons (C19, C31) |
| 3 | Hover over or focus B | B ghosts on the visible timetable |
| 4 | Click "Compare with current" on B | Swap dialog: Before (C) / After (B), Gain / Give up |
| 5 | Click "Back to alternatives" (C09) or "Use this section" | Back to the drawer, or on to the review dialog |
| 6 | Accept, then click Undo in the toast (C08) | Plan returns to its previous state; toast confirms "Change undone" |

**End state:** the student knows which sections fit, what each one costs, and that "Undo" or "Restore previous plan" reverses a change.

### Task 3 (Complex): keep two weeks, compare them, choose one, and learn what remains

| Step | User action | System response |
|---|---|---|
| 1 | Preview A, then click "Save as option" | Toast "Saved as Option 1 · Section A"; still in the workspace; the Options tab badge shows (1) |
| 2 | Preview B, then click "Save as option" | Options (2) |
| 3 | Open Options, tick both, click "Compare 2 options" | Compare page with nothing pre-selected (C16); differences listed (C20) |
| 4 | Click "Choose this option" under Option 2 (Thu afternoon free) | The primary button becomes "Review Option 2" |
| 5 | Review, then click "Accept and update plan" | Workspace shows B as In my plan; Undo toast; status line (C01, C08) |
| 6 | Read the Next steps card | Register in SIS [Open SIS], registration window, seats left (C27) |

**End state:** the chosen section is in the plan, and the student can name the remaining step (SIS registration) and its window.

---

## 6. Visual design system

The V3 palette and typography are kept where Phase 3 found no problems. Text contrast measured 5.98:1 or higher. Changes are limited to state encoding and sizes.

### 6.1 Colour tokens

| Token | Value | Use | Contrast note |
|---|---|---|---|
| `--text` | #162338 | Headings, block titles | 15.8:1 on white |
| `--text-muted` | #485B70 | Secondary text | 6.99:1 on white (measured in V3) |
| `--surface` | #FFFFFF | Panels | — |
| `--canvas` | #F4F6FA | Page background | — |
| `--planned` | #E9EEF3 | Existing classes | Text #33435A on it ≥ 8:1 |
| `--locked` | #253953 | Locked classes (plus lock icon) | White text 11.7:1 (measured) |
| `--primary` | #1447C8 | Primary buttons, focus ring, selected | White text 7.6:1 |
| `--preview` | #1447C8 outline, white fill | Preview blocks (dashed 2 px) | Pattern plus word, not colour alone |
| `--in-plan` | #086440 | In my plan (plus check icon) | 6.4:1 on #E5F5EB (measured) |
| `--danger` | #A62620 | Overlap outline, errors | 7.19:1 on white (measured) |
| `--warning` | #8A5A00 on #FFF4D6 | Low seats | 5.4:1 |

Rules:

- **No per-section accent colours** (C29). Every state is encoded by **three cues together**: fill or outline pattern, an icon, and a word.
- Red is reserved for overlaps and errors, and green for "In my plan".

### 6.2 Typography

| Role | Size / weight | Notes |
|---|---|---|
| Page title | 28 / 600 | "Course planning", "Options" |
| Section heading | 20 / 600 | Panel titles |
| Body | 14–16 / 400 | Never below 14 px (C28) |
| Block title | 14 / 600 | Course code inside timetable blocks |
| Block time, tags, legend | 12 / 500 | Minimum size anywhere (C28) |
| Font | Inter (fallback: system-ui) | Already used in V3; tabular numbers for times |

### 6.3 Layout and components

- **Grid:** an 8-pt spacing scale, 32 px page margins and 16 px gaps between columns.
- **Heights:** timetable rows are 56 px per hour (up from 55 px per hour in V3). Mini-grids use 28 px per hour, so 12 px labels fit (C28).
- **Buttons** (one primary per panel):
  - primary: filled blue;
  - secondary: outlined;
  - tertiary: text.
  - All have a minimum height of 40 px and a minimum width of 44 px.
- **Overlays:** a drawer (480 px), a dialog (max 960 px), a toast (bottom-left, 10 s with Undo) and a coach-mark.
- **Icons:** one outline icon set (Lucide) for lock, check, overlap, help, close and external link.

---

## 7. Accessibility specification

| Area | Requirement | Standard / heuristic |
|---|---|---|
| Colour independence | Every state has a pattern, an icon and a text label | WCAG 2.2 SC 1.4.1 · C29 |
| Text size and contrast | ≥ 12 px labels, ≥ 14 px body, ≥ 4.5:1 text contrast | SC 1.4.3 · C28 |
| Structure | The timetable is a `<table>` with day and time headers. Each block has a label such as "CSC3150 Section A, Preview, Tuesday 13:30 to 14:50". | SC 1.3.1 · C30 |
| Announcements | An aria-live region announces "Previewing Section A", "Saved as Option 1", "Plan updated, Undo available" | SC 4.1.3 · H1 |
| Keyboard | Everything is reachable by Tab. Enter or Space activates. Esc closes overlays. Focus is trapped in dialogs and returned to the trigger. | SC 2.1.1, 2.4.3 · C22 |
| Focus visibility | A 3 px focus ring in `--primary` with a white inner ring | SC 2.4.7 |
| Time limits | The 10 s undo toast pauses on hover and focus. Plan history keeps undo available afterwards. | SC 2.2.1 |
| Motion | Drawer and toast animations respect `prefers-reduced-motion` | SC 2.3.3 |
| Language | Plain words (Preview / Saved option / In my plan), no codes in messages | H2, H9 |

---

## 8. Prototype build approach

This section also feeds the README's development plan.

### 8.1 Platform and tools

| Item | Choice | Reason |
|---|---|---|
| Target | Desktop browser (Chrome, Edge, Safari), 1280–1920 px wide | Matches the V3 device decision and the desktop SIS context |
| Language | TypeScript | Typed data model for courses, sections and meetings |
| Framework | React 18 + Vite | Component reuse across the timetable, mini-grids and cards; fast build |
| Styling | CSS variables for the tokens in §6 | One source for colour and size rules |
| State | `useReducer` state machine (§3.1) and the browser's `localStorage` | Real persistence of options and plan within one browser |
| Design file | Figma V4 (updated from V3) | The design link the report requires |
| Hosting | Static deployment (e.g. Vercel or GitHub Pages) | Gives the live link; no server needed |
| Testing | Manual task walkthroughs, keyboard-only pass, axe DevTools, NVDA screen reader spot checks | Covers H11 checks |

### 8.2 Mock data (no database)

```text
data/
  courses.json    4 courses: CSC3150 (5 sections), CSC3170 (locked), CSC4130, ENG2001 …
  plan.json       the student's starting plan (6 courses, CSC3170 locked)
  degree.json     the systems elective requirement (1 of 2 completed)
  sis.json        sample registration window, seat counts, waitlist rule text
```

- **Overlap detection:** a function compares the day and start/end minutes of every pair of meetings. Eligibility = prerequisite met ∧ not completed ∧ seats > 0 ∧ no overlap with locked or planned meetings.
- **Cost lines** are computed from the free blocks before and after a change, e.g. "Fri morning stays free". They are not hard-coded text.
- **"Open SIS"** opens a mock page that clearly says "Simulated SIS". No real registration happens.

### 8.3 Technical considerations and challenges

| Challenge | Approach |
|---|---|
| Drawing overlapping meetings legibly | Overlapping blocks are laid out as stacked full-width blocks with a callout, never as squeezed half-width columns (C24) |
| Keeping a semantic table while blocks span several rows | One `<table>` for structure and screen readers, with blocks positioned on an overlay layer. Each block's label carries the full information. |
| Focus management across drawer → dialog → toast | Focus returns to the trigger on close; the toast is reachable with F6 or Tab |
| Undo after commit | Keep a plan-history stack in state; "Undo" pops the last change |
| State persistence | `localStorage` is used for convenience only. A reset link restores the sample state for evaluators. |
| Scope creep | Only what the three flows need: 4 courses, 1 elective requirement, up to 3 options |

---

## 9. Verification plan

Before recording the video, each fix is checked against its violation. The pass condition is a concrete observation.

| ID | Check | Pass when |
|---|---|---|
| C01 | Accept Option 1, then open Course workspace | Section shows "In my plan" and the status line is present |
| C02 | Open Options with nothing saved | The empty state shows and no section is placed on the grid |
| C05 / C13 | Search all screens for "trial", "snapshot", "Plan A", "Fixed" | No occurrences |
| C08 | Accept, then Undo; accept, wait 10 s, then Plan history → Restore | Both return the previous plan |
| C12 / C21 | "Save as option" from a preview, from the swap dialog and from section D | Always stays on the page; the option is added |
| C27 | Read the Next steps card | It shows the SIS link, the registration window and seats |
| C16 | Open Compare | Nothing is selected; the primary button is disabled |
| C22 | Press Esc in every overlay | Each overlay closes (Back on the accept dialog) |
| C28 | Inspect computed font sizes | No text below 12 px |
| C29 | Greyscale screenshot of preview vs in-plan | The two states are still distinguishable |
| C30 | NVDA reads a timetable cell | It reads course, section, state, day and time |
| All flows | One member who did not build the screen completes Tasks 1–3 unaided | All three tasks are completed without hints |

The results go into the Phase 4 Team Process record and the report section "Prototype refinement".

---

## 10. Demo video plan (≤ 3 min, MP4)

| Time | Scene | What to show |
|---|---|---|
| 0:00–0:20 | Context | A student fitting a section around locked classes before SIS registration; PlanPlayground as the planning step |
| 0:20–0:45 | Task 1 | Preview A → read times and cost line → click again to close → "timetable unchanged" |
| 0:45–1:35 | Task 2 | Overlap badge on C → stacked overlap → alternatives with cost lines → swap dialog → accept → Undo |
| 1:35–2:30 | Task 3 | Save two options → Options page → Compare (no default) → choose → accept → Next steps card → Open SIS (mock) |
| 2:30–2:55 | What changed | Before/after cuts for C01, C05, C08, C12, C27; a keyboard-only and screen-reader moment |
| 2:55–3:00 | Close | Product name and team |

Recording settings: 1440 × 900 browser window, cursor highlight, captions for every narration line (H11), and a background track kept below the voice.

---

## 11. Known limitations (draft for the README)

- **One course flow with sample data.** Four courses and one degree requirement are hard-coded, and the timetable covers 08:00–18:00 Monday to Friday.
- **No real SIS connection.** Seats, the registration window and waitlist rules are sample values. "Open SIS" opens a simulated page (C25 and C31 are partly fixed for this reason).
- **Persistence is per browser** (`localStorage`). Plans are not shared across devices or with advisors.
- **Desktop only.** Below 1280 px the three-column layout is not supported. A mobile layout is future work.
- **Accessibility.** Tested with keyboard, axe and NVDA spot checks, but not with screen-reader users or a full WCAG audit. Drag-and-drop is intentionally not used, so no pointer-only actions exist.
- **No user testing of V4 with target users before submission.** The verification relies on team walkthroughs.

---

## 12. Schedule and owners

| Date | Eric | Mason | Zhang |
|---|---|---|---|
| 2026.11.10 | Vocabulary pass (C05, C13); Figma V4 key screens; tokens and type (§6) | Data model, overlap logic, state machine; C01, C02, C08, C12, C21 | Next steps card (C27); help panel (C26); excluded-section text (C31) |
| 2026.11.11 AM | Compare and swap visuals (C16, C20, C24, C29) | Options page (C11), undo toast, Esc and focus (C22) | Accessibility pass (§7); verification table (§9) |
| 2026.11.11 PM | Video recording | Deploy, live link | README (setup, context, development plan, limitations) |
| 2026.11.12 AM | Video edit (≤ 3 min) | Report: Phase 4 section | Report: Phase 3 section; final zip check |

**Definition of done:**

- every row of §9 passes;
- the live link and Figma V4 link work in a signed-out browser;
- the README covers setup, context, tasks, development plan and limitations;
- the video is under 3:00.
