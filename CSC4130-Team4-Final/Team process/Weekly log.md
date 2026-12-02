# PlanPlayground final project: weekly team process

CSC4130 Final Project · Undergraduate Team 4

The brief asks the team to document the development process as it happens. Add one section per week, newest last. Link evidence (commits, screenshots, test notes) rather than pasting it in.

---

## Week of 30 November 2026

| Date | Who | Work | Evidence |
|---|---|---|---|
| 30 Nov | | Read the final project brief; drafted the Part 1 development plan | `Part 1 Development Plan.md` |
| 30 Nov | | Set up `CSC4130-Team4-Final/`; ported V4 to Vite + TypeScript (modules, strict types, unit and smoke tests, hosted and single-file builds) | `app/` |
| 30 Nov | | Visual and motion refresh: Geist typeface, retuned tokens, component states (press, focus, disabled), a two-line status bar, "draw" and "fill" focal motion, a reduced-motion path that keeps fades. Also fixed the verification-record items: wording, focus return, screen-reader table, `aria-describedby`. | `app/src/styles.css`; before/after captures in `app/.impeccable/review/` (local only) |
| 30 Nov | | Fixed choppy, flickering screen and panel swaps. Whole-region changes (screen, course list, decision panel, alternatives drawer, status bar) now run through the browser's View Transitions API as cross-fades and slides; entrances no longer replay when returning to a screen. | `app/src/ui/render.ts`, "Region transitions" in `app/src/styles.css` |
| | | | |

**Decisions this week:**

- Modern refresh rather than redesign: kept the layout, every state, and what each colour means, so the evaluated V4 design and its heuristic fixes still apply.
- Kept V4's framework-free architecture and split it into typed modules instead of rewriting in React. Reason: no rewrite risk, and the V4 logic was already working.

**Technical challenges:**

-

**Next week:**

-

---

## Week of 7 December 2026

| Date | Who | Work | Evidence |
|---|---|---|---|
| | | | |

**Decisions this week:**

**Usability and accessibility findings:**

**Next week:**
