# CSC4130 Project: PlanPlayground

CSC4130 Human-Machine Interaction · Undergraduate Team 4

This folder holds the team's full design journey for redesigning course planning around the university's Student Information System (SIS): needfinding interviews (Assignment 1), ideation, prototyping and heuristic evaluation (Assignment 2), and the final project brief.

**PlanPlayground** is a desktop web tool for *planning* a course section on the student's own weekly timetable before *registering* for it in SIS. It previews sections, explains overlaps with locked classes, compares alternatives, and hands off the remaining registration steps. It never registers anything itself.

---

## Project structure

```
CSC4130_project/
├── README.md                          ← this file
├── 4130_final.pdf                     Final project brief (due 18 Dec 2026)
│
├── CSC4130-Team4-Final/               Final project (in progress)
│   ├── app/                           Functional application: Next.js + TypeScript + Tailwind CSS (see app/README.md)
│   ├── Team process/                  Part 1 development plan, weekly log
│   ├── Testing/                       Usability and accessibility testing
│   ├── Report/                        Final report (ACM format)
│   └── Presentation/                  Final presentation slides
│
├── CSC4130-Team4-Assignment1/         Assignment 1: needfinding
│   ├── Interview Plan.md              Research objectives, method, question guide
│   ├── SIS 选课系统用户体验访谈.md       Interview template
│   ├── SIS-Interview-Master-P01-P08-2026-10-14.{md,docx}
│   │                                  Consolidated notes for all participants
│   ├── P06-P07-Material-Index.md      Index of the P06/P07 material package
│   ├── P06-P07-Sources.json           Portable source + hash manifest (P06/P07)
│   ├── P08-Master-Sources-2026-10-14.json
│   ├── Interview Consent Form/        Signed consent forms (01–03, 06–08)
│   ├── Interview Note/                Per-participant notes, ASR transcripts
│   │                                  (.md / .txt / raw .json), P06–P07 summary
│   └── Interview Record/              Raw audio/video recordings (.mp4, .mp3)
│
└── CSC4130-Team4-Assignment2/         Assignment 2: ideation → hi-fi prototype
    ├── Team process index.md          Weekly timeline of team work and evidence
    ├── Phase1/                        Ideation and low-fidelity testing
    │   ├── 方案1草图/                   Concept 1 sketches + description
    │   ├── 方案2草图/                   Concept 2 sketches + description
    │   ├── Paper prototype test recordings/   P01/P02 session videos
    │   ├── paper-controls-revision.pdf
    │   └── assignment-2 phase1 新版(1).zip
    ├── Phase 2 - Team Process and Phase 3 Handoff/
    │                                  Design record, evaluator brief, Figma V2
    ├── Phase 2 V3 - Phase 3 Evaluation/
    │                                  Design record, evaluator brief, Figma + HTML V3
    ├── Phase 3 - Heuristic Evaluation/
    │                                  Meeting & discussion records,
    │                                  consolidated violation workbook (.xlsx)
    ├── Phase 4 - High-Fidelity Prototype/
    │   ├── PlanPlayground-V4.html     Self-contained hi-fi prototype
    │   ├── README.md                  Setup, target device, operating instructions
    │   ├── Phase 4 Refinement and Prototype Design.md
    │   ├── Phase 4 Verification Record.md
    │   ├── Demo Video Script.md
    │   └── undergraduate-team4-assignment2-video.mp4
    └── Final submission/              Submitted report (.docx/.pdf) and zip
```

## Design journey at a glance

| Stage | Where | Output |
| --- | --- | --- |
| Needfinding | `CSC4130-Team4-Assignment1/` | 8 planned semi-structured interviews on SIS registration; notes, transcripts, consolidated master |
| Ideation & lo-fi | `Assignment2/Phase1/` | Two sketched concepts; paper-prototype sessions with two participants |
| Mid-fi prototype | `Assignment2/Phase 2*` | Figma V2 → V3 (plus HTML V3) with evaluator briefs |
| Heuristic evaluation | `Assignment2/Phase 3 - Heuristic Evaluation/` | Individual and consolidated violation workbook |
| Hi-fi prototype | `Assignment2/Phase 4 - High-Fidelity Prototype/` | Coded V4 HTML prototype, verification record, demo video |
| Final project | `CSC4130-Team4-Final/`, brief in `4130_final.pdf` | Functional application, final report and presentation (in progress) |

## Running the current prototype

The latest prototype is a single HTML file with no dependencies:

1. Open `CSC4130-Team4-Assignment2/Phase 4 - High-Fidelity Prototype/PlanPlayground-V4.html` in a desktop browser.
2. If the browser blocks local files, serve the folder instead (requires Node.js):

   ```bash
   npx http-server "CSC4130-Team4-Assignment2/Phase 4 - High-Fidelity Prototype" -p 5174 -c-1
   ```

   then visit `http://localhost:5174/PlanPlayground-V4.html`.

See that folder's `README.md` for target device, context of use and operating instructions.

## Notes

- Interview recordings, transcripts and consent forms contain participant data. Keep them within the team and course submission.
- Course registration and waitlist outcomes in the prototype are simulated.
