# Phase 4 verification record

CSC4130 Human-Machine Interaction / Team 4 · PlanPlayground V4

| | |
|---|---|
| Date | 2026.11.10 |
| Build checked | `PlanPlayground-V4.html` (this folder), served locally on port 5174 |
| Browser | Chromium-based browser pane, viewport 1440 × 900 |
| Starting state | `localStorage` cleared, so the prototype starts from the sample data |
| Method | Scripted walkthrough: controls were activated in the page, then the rendered text, accessibility attributes, computed styles and app state were read back. Two screenshots were taken with a greyscale filter for C29. |
| Checklist | `Phase 4 Refinement and Prototype Design.md` §9 |

## 1. Results against §9

| ID | Check | Observed | Result |
|---|---|---|---|
| C01 | Accept Option 1, then look at Course workspace | After **Accept and update plan** the app returns to Course workspace. Section A shows "In my plan" in the section list, on the grid and in the screen-reader table. The status bar reads "Showing your plan · CSC3150 A, updated today at …". | **Pass** |
| C02 | Open Options with nothing saved | "No saved options yet" with an explanation and **Go to Course workspace**. No section is placed on the grid. | **Pass** |
| C05 / C13 | Search all screens for "trial", "snapshot", "Plan A", "Fixed" | Text was collected from 21 screens and states (idle, help, preview, overlap, drawer, swap, review, accepted, Options, Compare, search, another course). "trial", "snapshot", "Plan A" and "Plan B" never appear. **"Fixed in your plan"** appears as a group label for the fixed plan courses in search. The help glossary also says "Kept in Options to compare weeks"; §3.1 retires "kept". | **Pass with 2 wording fixes** (see 2.1) |
| C08 | Accept, then Undo; accept, wait 10 s, then Restore | Undo in the toast returns the plan to empty ("Change undone. Your previous plan is back."). After a second accept the toast is gone at 11 s, and **Restore** next to "Previous plan: no CSC3150 section" empties the plan again. Restore also steps back one change at a time: after A then B, Restore returns A. | **Pass** |
| C12 / C21 | "Save as option" from a preview, from the swap dialog and from Section D | From A's preview: toast "Saved as Option 1", still in the workspace, Options shows 1. From the swap dialog (C → B): toast "Saved as Option 2", the swap dialog stays open. From D: Option 3. Saving an already saved section is refused: "CSC3150 Section A is already saved as Option 1." | **Pass** |
| C27 | Read the Next steps content | After accepting, the right panel reads "Section A is in your plan", "This updates your planning timetable only. You still need to register in SIS.", "Register CSC3150 · Section A in SIS" with **Open SIS**, the registration window 2026.11.18 09:00 – 2026.11.25 17:00 (sample), and "6 seats left". | **Pass** (the panel has no "Next steps" heading; see 2.3) |
| C16 | Open Compare | **Compare 2 options** is disabled until two options are ticked ("Tick one more option to compare."). Ticking a third replaces the oldest, so no more than two stay selected. In Compare, neither "Choose this option" is pressed and the primary button reads "Choose an option" (disabled). After choosing, it reads "Review Option 1". Differences are listed under each week ("Frees Thu afternoon; takes Fri morning"). | **Pass** |
| C22 | Press Esc in every overlay | Help, search, preview, alternatives drawer and swap dialog all close on Esc. In the review dialog Esc means Back and returns to the swap dialog. `?` opens help and `/` opens search. | **Pass** (focus return still needs a manual check, see 2.2) |
| C28 | Inspect computed font sizes | Every visible element with its own text was checked on all 21 screens. None is below 12 px. | **Pass** |
| C29 | Greyscale screenshot of Preview vs In my plan | In greyscale, Preview (dashed border, eye icon, "Preview"), In my plan (solid border, check icon, "In my plan"), Replaced (hatch, icon, "Replaced") and Locked (dark fill, lock, "Locked") are all distinguishable. | **Pass** |
| C30 | A screen reader reads a timetable cell | Not tested with NVDA. Code inspection: the visual grid is `aria-hidden`; a visually hidden table captioned "Your week" (`th scope="col"`: Day, Time, Course, State) lists every meeting, e.g. "Monday · 10:30–11:50 · CSC3150 Section C · Preview, overlaps a class". A polite live region announces previews, saves, undo and plan updates. | **Partly checked**: needs an NVDA pass |
| All flows | A member who did not build the screen completes Tasks 1–3 unaided | Not done: this needs a team member. | **Open** |

**Summary: 10 of 12 rows pass (two with small follow-ups), C30 is partly checked, and the unaided team walkthrough is still open.**

## 2. Issues found

### 2.1 Wording (minor, H4 · C05 / C13)

1. Search groups the fixed plan courses under **"Fixed in your plan"**. Suggested: "Already in your plan" or "Your other classes".
2. The help glossary describes Saved option as **"Kept in Options to compare weeks."** Suggested: "Saved in Options to compare weeks."

### 2.2 Accessibility details (minor, H11)

3. **Focus after Esc.** In the scripted run, focus went to the page body after Esc on help and on the swap dialog. The script activated buttons without focusing them first, so the app may never have recorded a trigger to return to. Repeat this with a real keyboard (Tab to the control, Enter, then Esc) before reporting C22 focus return as passing.
4. **Esc on the swap dialog closes both the swap and the drawer.** **Back to alternatives** does return to the drawer, so this is acceptable, but it differs from the review dialog, where Esc means Back.
5. **Screen-reader table during a preview.** While Section C is previewed with B in the plan, the grid marks B as "Replaced", but the hidden table still lists B as "In my plan". The overlap row says "overlaps a class" without naming CSC3170.
6. **Disabled "Use this section".** For an overlapping section the button is disabled and the reason is shown next to it ("Unavailable while it overlaps a locked class."). The reason is not linked with `aria-describedby`, so a screen reader may announce the button without it.

### 2.3 Documentation mismatches (no change to the prototype needed)

7. The design report (§2, §4 S4, §4 S9, §9) mentions a "Compare with current" button and a "Next steps" card. The prototype uses **Compare** on each alternative card, and the post-accept panel is headed "Section … is in your plan". The README already follows the prototype.
8. The design report and README described the timetable itself as the semantic table. In the build, the visual grid is hidden from screen readers and a separate hidden table carries the structure. The README has been corrected.

## 3. Not covered by this run

- NVDA (or any screen reader) listening test.
- Real keyboard-only pass, including the focus trap inside dialogs and focus return.
- An automated accessibility scan (axe DevTools).
- The unaided walkthrough of Tasks 1–3 by a member who did not build the screen.
- Safari and Edge, and widths other than 1440 px (minimum supported 1280 px).
- **Open SIS** was not clicked, because it opens a new tab.

## 4. Next actions

| Item | Owner (per §12) |
|---|---|
| Fix wording items 1–2 | Eric |
| Fix items 5–6 and re-check focus return (item 3) with a real keyboard | Mason / Zhang |
| NVDA spot check, axe scan, unaided team walkthrough | Zhang |
| Align design report wording with the build (items 7–8) | Report authors |
