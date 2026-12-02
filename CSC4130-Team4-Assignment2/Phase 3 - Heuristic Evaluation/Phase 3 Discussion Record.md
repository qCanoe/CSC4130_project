# Phase 3 heuristic evaluation record

CSC4130 Human-Machine Interaction / Team 4 · Phase 3

- **Evaluated build:** PlanPlayground V3 (`Phase 2 V3 - Phase 3 Evaluation/PlanPlayground-V3.html`). It has 31 states and three task starts, and runs on desktop at 1440 × 900.
- **Workbook:** `undergraduate-team4-assignment2-violation.xlsx` (same folder)
- **Evaluators:** Eric, Mason, Zhang

## 1. How the evaluation was run

1. **Baseline.** All evaluators used V3 and the three scenarios in the Phase 3 Evaluator Brief:
   - Simple: preview section A.
   - Moderate: replace the conflicting section C.
   - Complex: save two weeks, compare them and accept one.
2. **Coverage.** Every one of the 31 states was opened. All 169 click targets were traced to their destinations. This included the off-path states: course search, the locked-course view, the full section E, saving snapshot B first, and plan D.
3. **Checks beyond looking.**
   - Text contrast was measured on the exported screens. Grey text is 6.99:1 on white and 5.98:1 on grey blocks; the red "Full" label is 7.19:1.
   - The HTML build was inspected. It has no handler for Esc. For screen readers, each screen's image alt text is only the state title.
4. **Independent drafts with a focus.** To widen coverage, each member took a primary focus while still covering all tasks and the rest of the interface:
   - Mason: flow, state and recovery (H1, H3, H5, H7).
   - Eric: wording, consistency and visual hierarchy (H2, H4, H6, H8).
   - Zhang: errors, help, accessibility and inclusion (H6, H9–H12).
5. **Consolidation.** The individual lists were merged into one list ordered H1 → H12.
   - Duplicates were merged under the heuristic that names the root problem.
   - Severity follows the rule in section 3.
   - Every merge and every borderline rating is logged in section 4 and in the workbook's *Consolidation Log* sheet.

## 2. Member check

Each member reran the three tasks on V3 and marked every row of their own sheet. Nobody rejected a row and no new findings came up. The three overlaps (C02, C27, C29) suggest the focus areas worked as intended.

| Member | Rows | Confirm | Edit | Reject |
|---|---|---|---|---|
| Eric | 11 | 9 | 2 | 0 |
| Mason | 14 | 13 | 1 | 0 |
| Zhang | 9 | 7 | 2 | 0 |

Edits applied to the consolidated list:

- **Eric, C06.** Fix now states the full course title explicitly instead of a placeholder.
- **Eric, C14.** Keep screen reference 02.09 so the hi-fi build can check the dialog background. Severity stays 1.
- **Mason, C03.** Fix changed from full banner to slim status bar to avoid extra visual load.
- **Zhang, C28.** Rationale adds that the 1440 × 900 frame scales down on a 13-inch laptop.
- **Zhang, C31.** Claim softened to 'more likely'; no data showing it always happens.

## 3. Severity rule

| Rating | Used when |
|---|---|
| 3 Major | The issue misleads or blocks completion of one of the three tasks, or makes an irreversible wrong commitment likely. |
| 2 Minor | The issue slows or confuses the student, but they can recover without help. |
| 1 Cosmetic | The issue is visual or wording polish, or only slows expert users. |
| 4 Catastrophe | Not used, because no flow was impossible to finish. |

## 4. Merge and severity decisions

| Item | Question | Proposed resolution and reasoning | Status | Team decision |
|---|---|---|---|---|
| C02 | Mason filed as H1, Eric as H4 | Proposed H1. The core problem is that the screen reports a trial that does not exist (status). The tab-versus-wizard inconsistency is secondary and is noted in the rationale. | Merged | Agreed: H1. Eric asked to keep the H4 angle (tab behaving like a wizard) in the rationale. |
| C27 | Mason filed as H1 ('end state unclear'), Zhang as H10 ('no next-step guidance') | Proposed H10. 'Plan updated' is visible, so status is shown. What is missing is task-focused guidance on the concrete SIS steps. | Merged | Agreed: H10. Status is shown; the guidance content is what is missing. |
| C29 | Eric filed as H8 (arbitrary accent colours), Zhang as H11 (teal vs green) | Proposed H11. The serious effect is that colour-deficient users cannot separate trial from in-plan. Eric's accent-colour point folded into the same fix. | Merged | Agreed: H11. Eric's accent-colour point folded into the same fix. |
| C04 / C23 | Both about the Degree requirements panel | Kept separate: C04 is missing feedback (H1), C23 is visual weight (H8). One Phase 4 change can fix both. | Kept separate | Agreed. One Phase 4 change fixes both. |
| C12 / C21 | Both about the snapshot entry point | Kept separate: C12 is inconsistent labels (H4, Task 1); C21 is the rigid order (H7, Task 3). One fix ('Save as option' everywhere) resolves both. | Kept separate | Agreed. One shared fix ('Save as option' everywhere). |
| C01 | Severity check | Could be read as a static-prototype artefact. Kept at 3 because the brief asks us to judge what is implemented, and the vanishing plan directly misleads in Task 3. | Decided | Severity 3. It misleads in Task 3, and the fix is one extra workspace state. |
| C05 | Severity check (2 vs 3) | Proposed 3: the A/B collision can produce a wrong choice in Task 3, not just slower reading. | Decided | Severity 3, unanimous. Zhang's point that each label is readable alone is kept in the rationale. |
| C12 | Severity check (2 vs 3) | Proposed 3: it diverts Task 1 into another tab and flow without intent. | Decided | Severity 3. The control is prominent in Task 1; the workspace tab gives a way back, so not a 4. |
| C30 | Scope check | It is a property of the HTML export, not the visual design. Proposed: keep it as an Extra Violation and repeat it in README limitations. | Decided | Keep as Extra Violation, severity 2, and also list it in the Phase 4 README limitations. |
| Search field | Considered and rejected | Free-text search is unavailable, but the README declares this, and the brief says not to report missing features. Not filed. | Rejected | Agreed: not filed. |
| Contrast | Considered and rejected | Measured grey text on white at 6.99:1 and on grey blocks at 5.98:1, both above WCAG AA 4.5:1. No contrast violation filed; size is filed under C28. | Rejected | Agreed: not filed. Zhang re-checked the measurements (≥ 5.98:1). |

## 5. Team meeting

- **Date / time:** 2026.11.07, about 45 minutes
- **Attendees:** Eric, Mason, Zhang
- **Note-taker:** Mason

The full minutes are in `Phase 3 Meeting.md`. Main outcomes:

1. **C01 stays at severity 3.** Eric asked whether it was only a static-prototype limitation. The team kept 3 because the brief evaluates what is implemented, it misleads in Task 3, and the fix is one extra state.
2. **C05 and C12 are severity 3.** Zhang first proposed 2 for C05. The compare screen (03.05), where A/B is the only identifier, settled it.
3. **C30 stays as an Extra Violation** and also goes into the README limitations.
4. **All proposed merges and rejections were confirmed** (see section 4).
5. **All six major violations go into the Phase 4 fix plan,** with owners. Five related minor fixes are taken on in the same pass (C13, C16, C18, C28, C29).

## 6. Result

The final consolidated list has **31 violations**: 6 major, 20 minor and 5 cosmetic. It covers all twelve heuristics, with at least three findings for each task flow.

### Major findings (severity 3)

| ID | Heuristic | Task | Sev | Description | Phase 4 plan |
|---|---|---|---|---|---|
| C01 | H1 | 3. Complex Task | 3 | After 'Accept and update plan' (03.09 Plan A updated / 02.10 Plan D updated), clicking 'Start another trial' or the 'Course workspace' tab returns to 01.01, where CSC3150 is no longer in the timetable. The section the student just accepted disappears. | Fix (core flow). |
| C02 | H1 | All Tasks | 3 | The 'Snapshots' tab in the top bar always opens 03.01, which already shows CSC3150 A as a 'Trial' and says 'Keep your first option', even if the student never tried section A (e.g. from 01.01, from the section D preview, or after Plan D was accepted). | Fix. |
| C05 | H2 | All Tasks | 3 | One section moves through at least eight labels: Preview, Trial, Keep trial, 'Section D kept', Snapshot, Plan A, Accept and update plan, Register in SIS. The letters A/B are also used for sections, snapshots and plans at the same time, so 'Plan A' can mean section A or snapshot A. | Fix (vocabulary pass across all screens). |
| C08 | H3 | 3. Complex Task | 3 | After 'Accept and update plan' (03.09, 03.10, 02.10) the only action is 'Start another trial'. There is no undo and no way to return to the previous plan. | Fix. |
| C12 | H4 | 1. Simple Task | 3 | 'Keep trial' does three different things. In 01.02 and 02.04 'Keep trial A' jumps to the Snapshots tab and asks to save snapshot A. In 02.06 'Keep trial D' stays in the workspace and offers 'Review plan D'. In 02.05 the same position reads 'Keep and save snapshot B'. | Fix. |
| C27 | H10 | 3. Complex Task | 3 | After acceptance (03.09/03.10/02.10) the only guidance is 'Register separately in SIS to request a seat'. There is no SIS link, deadline, registration window or checklist of what remains. | Fix. |

These six findings feed directly into Phase 4 through three changes:

- one state vocabulary used everywhere;
- an accepted plan that stays in the workspace and can be undone;
- a *Next steps* card that tells the student how to register in SIS.
