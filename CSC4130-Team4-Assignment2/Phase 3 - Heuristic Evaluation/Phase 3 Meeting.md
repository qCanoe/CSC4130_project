# Phase 3 consolidation meeting — minutes

CSC4130 Human-Machine Interaction / Team 4 - Phase 3 heuristic evaluation

| | |
|---|---|
| Date / time | 2026.11.07 |
| Attendees | Eric, Mason, Zhang |
| Note-taker | Mason |

---

## 1. Individual results

Before the meeting, each member reran the three tasks on V3 and marked their own sheet.

| Member | Rows | Confirm | Edit | Reject | New |
|---|---|---|---|---|---|
| Eric | 11 | 9 | 2 | 0 | 0 |
| Mason | 14 | 13 | 1 | 0 | 0 |
| Zhang | 9 | 7 | 2 | 0 | 0 |

**Edits reported**

- **Eric, C06.** Asked that the fix state the full course title explicitly instead of a placeholder, so it is concrete.
- **Eric, C14.** Thought "Current trial" behind the plan D dialog is minor, but wanted the screen reference (02.09) kept so the hi-fi build can check it. Severity stays 1.
- **Mason, C03.** Reworded the fix from a full banner to a slim status bar above the timetable. A banner would add to the visual load Eric had already complained about in V1.
- **Zhang, C28.** Added that the 1440 × 900 frame scales down on a 13-inch laptop, so 9–10 px tags become smaller still. The rationale was updated.
- **Zhang, C31.** Softened the claim. Students with later registration windows *are more likely* to meet full sections; the team has no data showing it always happens.

Nobody rejected a row. Mason noted that the drafts overlap on three issues (C02, C27, C29). He took this as a sign that the focus areas worked, not as wasted effort.

---

## 2. Severity of C01: the accepted plan disappears from the workspace

**Background.** After "Accept and update plan", Course workspace shows the original timetable without CSC3150.

**Discussion**

- **Eric** asked whether this is simply a static-prototype limitation. In the real product the state would persist, so he was not sure it should count against the design.
- **Mason** replied that the brief asks the team to evaluate what is implemented. An evaluator or test participant who checks the workspace after accepting will see the plan vanish. Task 3 asks what remains before attending, and losing the plan at that point misleads.
- **Zhang** agreed with Mason. She added that the fix is cheap in Figma: one extra workspace state with the green "In your plan" blocks.

**Decision:** Keep at **severity 3**.
**Reason:** It misleads in a graded task flow, and it is cheap to fix in Phase 4. Eric agreed once the fix was confirmed to be a single new state.

---

## 3. Severity of C05 (wording) and C12 ("Keep trial")

**C05: eight state labels, with A/B reused for sections, snapshots and plans**

- **Zhang** first suggested severity 2: every label is readable on its own, and students eventually learn them.
- **Eric** argued for 3. When the second snapshot holds a section other than B, "Snapshot A / Plan A" no longer matches "Section A", and Task 3 ends in an accept decision. A wrong pick there is a wrong commitment, not just slower reading.
- **Mason** pointed to the compare screen (03.05). The only identifiers on it are "Snapshot A/B", so a student has nothing else to check against.

**Decision:** **Severity 3** (unanimous after the discussion). Zhang's point that the individual labels are clear is recorded in the rationale.

**C12: "Keep trial" leads to three different outcomes**

- **Mason** demonstrated it live. "Keep trial A" in 01.02 switches to the Snapshots tab, while "Keep trial D" in 02.06 stays in the workspace.
- **Eric** said the button sits in the most prominent position on the panel, so Task 1 users are likely to press it.
- **Zhang** agreed. She noted that the user can get back through the Course workspace tab, which is why the issue is not a 4.

**Decision:** **Severity 3**.

---

## 4. Scope of C30: the screen reader gets only the screen title

- **Eric** was unsure the issue belongs in a design evaluation, because it comes from how the HTML was exported.
- **Zhang** said the brief explicitly defines H11 to include screen-reader access to key information. The reviewer will open this same HTML build. Leaving the issue out would hide a real barrier in the deliverable.
- **Mason** proposed recording it in both places.

**Decision:** Keep C30 as an **Extra Violation, severity 2**, and also list it in the Phase 4 README limitations.

---

## 5. Merges and reclassifications

| Item | Decision | Note |
|---|---|---|
| C02 Snapshots tab invents a trial | Merged under **H1** | Eric accepted H1. He asked that the H4 angle (a tab behaving like a wizard) stay in the rationale. |
| C27 No next steps after accepting | Merged under **H10** | Mason agreed that the status *is* shown; what is missing is the content of the guidance. |
| C29 Trial teal vs in-plan green | Merged under **H11** | Eric's point about arbitrary accent colours is folded into the same fix. |
| C04 / C23 Degree panel | **Kept separate** | Different problems (missing feedback vs visual weight), but one Phase 4 change fixes both. |
| C12 / C21 Snapshot entry point | **Kept separate** | Different tasks and heuristics; one shared fix. |
| Free-text search | **Not filed** | The README declares it unavailable, and the brief says not to report missing features. |
| Text contrast | **Not filed** | Zhang re-checked the measurements (≥ 5.98:1); size is covered by C28. |

---

## 6. Summary sheet recommendations

- **R1 One state model, named by content.** Agreed. Eric asked for the final wording "Preview → Saved option → In my plan" to be used exactly in Phase 4, so the report and prototype match.
- **R2 Reversible acceptance and an actionable ending.** Agreed. Mason added that the Next steps card should repeat the seat count (link to C17).
- **R3 Accessibility pass.** Agreed. Zhang will cite WCAG 2.2 SC 1.4.1 and 1.3.1 in the report section.

---

## 7. Phase 4 fix plan

All six major violations will be fixed. None are left unaddressed.

| ID | Fix | Owner | Due |
|---|---|---|---|
| C01 | Accepted section stays in the workspace, with a status line under the title | Mason | 2026.11.07 |
| C02 | Snapshots becomes a plain list with an empty state | Mason | 2026.11.07 |
| C05 | Rename states (Preview → Saved option → In my plan); name options by content | Eric | 2026.11.07 |
| C08 | Undo toast after accepting, plus a "Previous plan" restore | Mason | 2026.11.07 |
| C12 | "Save as option" and "Use this section" used on every preview and trial | Eric | 2026.11.07 |
| C27 | Next steps card: Open SIS, registration window, seats left | Zhang | 2026.11.07 |

Minor fixes taken on in the same pass, because they share screens with the major fixes:

- C18 legend generated from the styles on screen
- C28 tags at least 12 px
- C29 pattern and icon cues
- C13 one label each for locked and preview
- C16 no default selection on the compare screen

The remaining minor and cosmetic items will be fixed if time allows. Any left will be listed with a reason in the report.

---

## 8. Actions

| Action | Owner | Due |
|---|---|---|
| Apply today's edits to Consolidated and the Consolidation Log *Team decision* column | Mason | 2026.11.07 |
| Finalise individual sheets (H1 → H12 order, remove the DRAFT note) | each member | 2026.11.07 |
| Update the counts and wording on the Summary sheet | Zhang | 2026.11.07 |
| Update `Phase 3 Discussion Record.md` sections 2, 5 and 6 | Mason | 2026.11.07 |
| Start the Phase 4 fixes in section 7 | as listed | 2026.11.07 |
