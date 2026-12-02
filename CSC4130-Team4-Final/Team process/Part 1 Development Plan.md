# Part 1 development plan: functional application

CSC4130 Final Project · Undergraduate Team 4 · drafted 30 November 2026

Due **Fri 18 Dec 2026, 5 pm**. The presentation, with a 2-minute live demo, is in **Week 14**, and Blackboard has not yet announced the slot. Aim to have the build demo-ready by **9 Dec**.

## 1. Review and refine (brief step 1)

Open items carried from Assignment 2 (`Phase 4 Verification Record.md` and the V4 README limitations):

| Item | Source | Action | Owner | Done |
|---|---|---|---|---|
| Wording: "Fixed in your plan" → "Your other classes"; "Kept in Options" → "Saved in Options" | Record §2.1 | Rename | | [ ] |
| Focus returns to the page body after Esc | Record §2.2 #3 | Re-test with a real keyboard; fix the trigger stack | | [ ] |
| Screen-reader table shows "In my plan" for a replaced section; the overlap row doesn't name CSC3170 | §2.2 #5 | Fix `srTable()` | | [ ] |
| Disabled "Use this section": reason not linked | §2.2 #6 | Add `aria-describedby` | | [ ] |
| Esc on the swap dialog closes both the swap and the drawer | §2.2 #4 | Decide: make it match the review dialog (Esc = Back) | | [ ] |
| C11: options cannot be renamed | Deferred | Implement rename | | [ ] |
| C25 / C31: waitlist only partly fixed | Partial | Simulate a waitlist position and seat release | | [ ] |
| `DESIGN.md` / `PRODUCT.md` referenced but missing | V4 README | Recover from OneDrive or the old zip | | [ ] |

## 2. Development scope (brief step 2)

**Must have:** Tasks 1–3 from V4: preview, resolve an overlap, save and compare options, accept, undo, and the handoff to SIS.

**Should add**, so the tasks form one coherent journey:

1. **First-run setup** (simulated import): choose a term, load current classes, mark which are locked.
2. **Plan any catalogue course**, not only CSC3150.
3. **"Ready for SIS" summary**: sections to register, the window and seats, with print or `.ics` export.

**Out of scope** (list as limitations): a real SIS connection, accounts or a backend, mobile layouts.

**Technology:**

| Item | Choice | Why |
|---|---|---|
| Language | TypeScript (strict), HTML, CSS custom properties | Typed state and logic; the V4 design tokens carry over unchanged |
| Build | Vite | Fast development server; static output |
| Framework | None: V4's state → render → morph architecture, split into modules | Keeps V4's working logic; no rewrite risk this close to the deadline |
| Tests | Vitest (+ jsdom) | Unit tests for scheduling logic; a smoke test of the key flow |
| Hosting | Static site (GitHub Pages or Vercel) | A working link for the report |
| Offline fallback | `vite-plugin-singlefile` | One HTML file in the submission zip |

## 3. Roles

| Role | Scope | Member |
|---|---|---|
| Front-end lead | Port, UI, design tokens, deployment | |
| Logic and data | State, multi-course planning, setup flow, sample data, tests | |
| UX, accessibility and testing | Verification fixes, usability sessions, NVDA and axe, README | |
| Everyone | Weekly log entries; own report and presentation parts | all |

## 4. Timeline

| Dates | Milestone | Done |
|---|---|---|
| 30 Nov – 2 Dec | Confirm scope and roles. Port V4 to Vite + TS (done 30 Nov). Deploy a first link. Start the weekly log. | [ ] |
| 3 – 6 Dec | Fix the verification items. Build setup, multi-course planning and the SIS summary. Extend the tests. | [ ] |
| 7 – 9 Dec | Usability test with 3–5 students (with consent), axe scan, NVDA pass. Fix major issues. **Freeze the demo build.** | [ ] |
| Week 14 | Presentation: live demo of Task 2, then Task 3 | [ ] |
| 10 – 18 Dec | Polish; README (access, device, context, operating instructions); report screenshots; final zip | [ ] |

## 5. Definition of done

- A reviewer can complete all core flows from the live link alone, using only the README.
- Every verification-record item is fixed or listed as a limitation.
- Usability findings are logged with the change each one led to.
- The README covers access and setup, target device, context of use, and operating instructions.
