# PlanPlayground V4: high-fidelity prototype

CSC4130 Human-Machine Interaction · Assignment 2 · Undergraduate Team 4 (Eric, Mason, Zhang)

| | |
|---|---|
| Prototype file | `PlanPlayground-V4.html` (this folder): open it locally in a browser |
| Design specification | `Phase 4 Refinement and Prototype Design.md` (this folder) |
| Heuristic evaluation | `../Phase 3 - Heuristic Evaluation/undergraduate-team4-assignment2-violation.xlsx` |

---

## 1. What PlanPlayground is

PlanPlayground is a desktop web tool for **planning** a course section before **registering** for it in the university's Student Information System (SIS).

Students at CUHK-SZ usually have compulsory classes that cannot move. When they add another course, they need to know which teaching section fits around those classes, and what each section does to the rest of their week. In our Assignment 1 interviews, students:

- rebuilt their weekly timetable on paper to check a section (P03);
- searched again and again for alternative sections (P05);
- placed compulsory classes first and fitted everything else around them (P07).

PlanPlayground puts that work on the student's own weekly timetable. A student can:

- **preview** a section on the real week before committing;
- see **which sections overlap** a locked class, and why;
- see **what each alternative costs** in free time ("Fri morning stays free · uses Tue/Thu 13:30");
- **save up to three options** and compare two of them side by side;
- **accept** one into a planning timetable, **undo** it if needed;
- leave with the steps that remain for registration in SIS, which is a separate action.

PlanPlayground never registers anything. The header says "Planning tool · not registration", and the review dialog and the panel shown after accepting say it again.

### When it is used

Before the registration window opens, typically once or twice a term, when a student is deciding which section of a course to take. The intended users are CUHK-SZ undergraduates on a laptop or desktop browser. They are not expert users of the tool.

---

## 2. How to set up the prototype

The prototype is **one self-contained HTML file**: styles, script, icons and sample data are all inline. It needs no install, no build step, no server and no internet connection.

### Option A: open the file (recommended)

1. Download or unzip this folder.
2. Double-click `PlanPlayground-V4.html`. It opens in your default browser.

### Option B: serve it locally

If your browser restricts local files, serve the folder with any static server, for example (requires Node.js):

```bash
npx http-server "Phase 4 - High-Fidelity Prototype" -p 5174 -c-1
```

Then open `http://localhost:5174/PlanPlayground-V4.html`.

### Browser and screen

- **Browsers:** a current version of Chrome, Edge or Safari.
- **Screen:** designed for a 1440 × 900 browser window. The minimum supported width is 1280 px. Phones and tablets are not supported (see Limitations).

### Starting from a clean state

Saved options and plan changes are kept in your browser (`localStorage`, key `planplayground-v4-courses`), so they survive a page reload. To start the tasks again from the sample data:

1. Open **Help** (the **?** button in the header, or press `?`).
2. Choose **Reset sample data**.

---

## 3. Words used in the prototype

Every section is in exactly one of three states. Each state is shown by a border style, an icon and a word, never by colour alone.

| State | Meaning | How it looks on the timetable |
|---|---|---|
| **Preview** | You are looking at a section on your week. Nothing is saved. | Dashed blue outline, eye icon, "Preview" tag |
| **Saved option** | A week you kept for comparison (up to 3). | Listed on the **Options** page |
| **In my plan** | The section is in your planning timetable. You still need to register in SIS. | Solid green, check icon, "In my plan" tag |

Other classes on the timetable:

- **Locked**: a compulsory class (CSC3170 in the sample). Navy with a lock icon. It can only be changed with your advisor.
- **Planned**: your other classes. Solid grey.
- **Overlap**: a red outline with a hatch and the shared time, shown only while previewing a section that clashes.

Above the timetable, the **free-time strip** shows a morning and an afternoon cell for each weekday. While you preview a section, cells it would take are marked with a minus, cells it would free are marked with a plus, and half-days that stay free keep a check.

---

## 4. Tasks supported by the prototype

The prototype implements the three task flows from our Phase 2 design, refined after the Phase 3 heuristic evaluation. All three use **CSC3150 Operating Systems**, which the student needs as a systems elective, next to the locked CSC3170 Database System.

### Task 1 (simple): preview a section, then leave the timetable unchanged

1. In **Course workspace**, click **Section A** of CSC3150 (or move to it and press `Enter`).
2. Its meetings appear as dashed **Preview** blocks on Tue/Thu 13:30–14:50. The status bar and the right panel show the times, the seats and what the section costs in free time.
3. Click **Section A** again, press `Esc`, or choose **Close preview**.

**Done when:** no Preview block remains and the panel confirms that your timetable is unchanged.

### Task 2 (moderate): resolve an overlap with a locked class, and know how to reverse it

1. Section C carries an **Overlaps CSC3170** badge before you click it. Click it.
2. The timetable draws the overlap with a red outline and the shared time. The panel explains the cause in plain words.
3. Choose **Find alternative sections**. A drawer lists the sections that fit, each with a cost line, and the excluded ones with the reason (overlap, or full).
4. Hover over or focus an alternative to ghost it on the timetable. Choose **Compare** on its card to see a before / after week (**Back to alternatives** returns to the drawer).
5. Choose **Use this section**, then **Accept and update plan** in the review dialog.
6. Click **Undo** in the toast, or later choose **Restore** next to "Previous plan" in the right panel.

**Done when:** you know which sections fit, what each costs, and that an accepted change can be undone.

### Task 3 (complex): keep two weeks, compare them, choose one, and learn what remains

1. Preview Section A and choose **Save as option**. You stay in the workspace, and the **Options** tab shows a count.
2. Preview another section that fits (for example Section B) and save it too.
3. Open **Options**, tick both cards and choose **Compare 2 options**.
4. Nothing is pre-selected. Read the differences under each week ("Frees … / Uses …"), then choose **Choose this option** under one of them.
5. Review the change and choose **Accept and update plan**.
6. Back in the workspace, the right panel reads "Section … is in your plan" and lists what remains: register the section in SIS (**Open SIS** opens a simulated page), the registration window, and the seats left.

**Done when:** the chosen section shows **In my plan** and you can name the step that remains (registration in SIS) and when it opens.

### Other things you can try

- Search the sample catalogue with `/` and open any of the nine courses with sections.
- Open a saved option on the timetable, replace it with the current preview, or delete it (with undo).
- Expand the degree-progress line in the right panel to see how a section counts toward a requirement.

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

## 5. How the prototype was developed

### 5.1 Platform, tools and languages

| Item | Choice | Why |
|---|---|---|
| Target platform | Desktop browser, 1280–1920 px wide (designed at 1440 × 900) | Students plan on a laptop, next to the desktop SIS. This matches the V3 device decision. |
| Languages | HTML5, CSS3 (custom properties for design tokens), plain JavaScript (ES2020) | No build step. The file opens offline and fits in the submission zip. |
| Framework | None | The Phase 4 design report first planned React 18 + Vite + TypeScript. The team switched to a single file so evaluators can open it by double-click with no tooling. |
| State | One state object, updated by named actions and re-rendered after each change, saved to `localStorage` | Options, the plan and its history are real state, not linked static screens. |
| Visual design | Design tokens and components recorded in `../DESIGN.md`, extended from the V3 Figma file | One source for colour, type, spacing and state styles. |
| Icons | Inline SVG stroke icons (lock, eye, check, warning, undo, replace, external link) | No external requests. |
| Delivery | The local HTML file, included in the submission zip | Evaluators open it directly; no hosting or server is needed. |
| Checking | Task walkthroughs, keyboard-only pass, automated accessibility checks, screen-reader spot checks | See `Phase 4 Refinement and Prototype Design.md` §9. |

### 5.2 Why V4 is coded rather than linked screens

V3 was 31 static Figma screens joined by click targets, and nothing was remembered between screens. Three of the six major violations from Phase 3 came directly from that:

- **C01:** the accepted plan disappeared from the workspace;
- **C02:** the Snapshots tab showed a trial that was never started;
- **C08:** an accepted plan could not be undone.

In V4 any section can be previewed, saved or put into the plan, in any order. Options persist, the plan keeps a history, and every acceptance can be undone.

### 5.3 How supporting components are simulated

There is no database and no connection to the real SIS. Everything is hard-coded sample data inside the HTML file:

- **Courses and sections.** Nine courses have sections to plan: CSC3150 (sections A–E, used by the task flows), CSC3100, CSC3050, CSC4001, CSC3180, CSC4120, MAT2040, STA2001 and DDA3020. Each section has a seat count and its weekly meetings.
- **The student's plan.** Five fixed classes (CSC4130, the locked CSC3170, ENG2001, CEC3000, GEA2000) form the starting week.
- **Degree requirements.** Each course belongs to a requirement with a completed / needed count, for example "Systems elective · 1 of 2".
- **SIS.** A sample registration window (2026.11.18 09:00 – 2026.11.25 17:00) and a plain-language waitlist rule. **Open SIS** opens a page generated in the browser that is clearly labelled "Simulated SIS". No registration happens.

The logic on top of the data is real, not scripted:

- **Overlap detection** compares the day and the start and end minutes of every pair of meetings.
- **Eligibility** = seats > 0 and no overlap with a locked or planned class.
- **Cost lines and the free-time strip** are computed from which half-days are free before and after a change. They are not hand-written text.
- **Undo** keeps a stack of previous plan entries. "Undo" and "Restore" pop from it.

### 5.4 Key technical considerations and challenges

| Challenge | How V4 handles it |
|---|---|
| Showing overlapping meetings legibly | Overlapping blocks are drawn full-width and stacked, with a red outline, a hatch and a callout naming the shared time, instead of squeezed half-width columns (C24). |
| A timetable that is visual and also readable by screen readers | The visual grid is hidden from screen readers. A visually hidden table captioned "Your week", with Day, Time, Course and State column headers, lists every meeting, including previews and overlaps, and updates with each change (C30). |
| Focus across drawer → dialog → toast | Overlays keep a trigger stack. Focus moves into each overlay and returns to the control that opened it when it closes. |
| Undo after commit | A plan-history stack in state. The undo toast lasts 10 s and pauses on hover and focus; Restore stays available afterwards. |
| Persistence without a backend | `localStorage` for convenience only, with a **Reset sample data** action for evaluators. |
| One file staying maintainable | Data, state, rendering and event handling are separate sections of the script. All colours and sizes come from CSS custom properties. |
| Scope | Only what the three task flows need, plus enough extra courses that search and the workspace feel realistic. |

### 5.5 How Phase 3 findings shaped V4

The Phase 3 heuristic evaluation consolidated **31 violations**, 6 of them major (severity 3). V4 plans a fix for every one of them: 29 full fixes and 2 partial fixes. None was disregarded. The full decision table, with the change for each violation, is in `Phase 4 Refinement and Prototype Design.md` §2. The main changes are:

- one vocabulary everywhere: Preview → Saved option → In my plan; "trial", "snapshot" and "Plan A/B" are gone (C05, C13);
- **Save as option** and **Use this section** behave the same from every screen (C12, C21);
- the accepted section stays visible as **In my plan**, with Undo and Restore (C01, C08);
- an Options page with a clear empty state replaces Snapshots (C02);
- after accepting, the right panel lists the remaining steps toward registration in SIS, with **Open SIS** (C27);
- overlap and full badges appear before anything is clicked (C15);
- help, keyboard support and minimum text sizes (C26, C22, C28).

---

## 6. Limitations

### Scope and data

- **Sample data only.** Course codes and titles follow the CUHK-SZ catalogue style but were not checked against the live catalogue. Sections, meeting times, seats, requirement counts, the registration window and the waitlist rule are invented sample values.
- **Fixed week.** The timetable covers Monday to Friday, 08:00–18:00. The student's other classes are fixed; only the course being planned can change.
- **No real SIS.** Nothing is registered. "Open SIS" opens a simulated page.
- **Two violations are only partly fixed.** C25 (full sections) and C31 (waitlist and seat release) need live data a prototype cannot have: the student's waitlist position and real registration window. V4 shows a realistic example and explains the rule in plain words, but cannot show the student's real position.
- **Options cannot be renamed** (part of C11 deferred). Options are named by content, for example "Option 1 · Section A".

### Persistence and devices

- **Per browser only.** Options and the plan live in this browser's `localStorage`. They are not shared across devices or with an advisor, and clearing site data removes them.
- **Desktop only.** Below 1280 px the three-column layout is not supported. A mobile or tablet layout is future work.

### Accessibility

What V4 does (target: WCAG 2.2 AA):

- Every state is shown by a border pattern, an icon and a word, not by colour alone.
- Text is at least 12 px, and body text at least 14 px; text contrast is at least 4.5:1.
- Screen readers get the week as a table of meetings (day, time, course, state), and state changes are announced through a live region (for example "Previewing …", "Saved as Option 1 …", "Plan updated … Undo is available. Next, register in SIS.").
- Everything works by keyboard, with a visible focus ring. Esc closes every overlay, and focus returns to the control that opened it.
- No drag-and-drop or other pointer-only actions.
- Animations are reduced when the operating system asks for reduced motion.
- The undo toast pauses while hovered or focused, and Restore keeps undo available after the toast has gone.

What it does not yet cover:

- It has been checked by the team with the keyboard, automated checks and screen-reader spot checks, **not** by screen-reader users and not with a full WCAG audit.
- The timetable is dense at 1280 px, and browser zoom above 125 % at that width has not been designed for.
- The interface is English only.

### Evaluation

- **V4 has not been tested with target users before submission.** Verification relies on team walkthroughs against the checklist in `Phase 4 Refinement and Prototype Design.md` §9, including one member who did not build a screen completing Tasks 1–3 unaided.

---

## 7. Files in this folder

| File | What it is |
|---|---|
| `PlanPlayground-V4.html` | The high-fidelity prototype (open this) |
| `Phase 4 Refinement and Prototype Design.md` | Phase 4 design report: violation decisions, interaction model, screens, flows, visual system, accessibility, verification and video plans |
| `Phase 4 Verification Record.md` | Results of the §9 checks against the build, with issues found |
| `README.md` | This file |

Related files elsewhere in the project: `../DESIGN.md` (visual design system), `../PRODUCT.md` (product brief), `../Phase 3 - Heuristic Evaluation/` (evaluation records and violation spreadsheet).
