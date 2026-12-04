# CSC4130 Final Project: PlanPlayground (CUHK-SZ)

**Undergraduate Team 4** · Due 18 December 2026, 5:00 PM · Brief: [4130_final.pdf](../4130_final.pdf)

**Live Demo:** [https://planplayground.vercel.app](https://planplayground.vercel.app)

---

## Deliverables Overview

| Folder | Contents | Brief Part |
| --- | --- | --- |
| `app/` | Functional web application (**Next.js 16 + TypeScript + Tailwind CSS**), deployed on Vercel. See [app/README.md](app/README.md). | Part 1 |
| `Team process/` | Part 1 development plan and weekly team process log | Part 1 (documentation) |
| `Testing/` | Usability test plan, consent forms, session notes, accessibility results | Part 1, step 4 |
| `Report/` | `undergraduate-team4-final-report.pdf` (ACM single-column, ≤ 21 pages) | Part 2 |
| `Presentation/` | `undergraduate-team4-final-presentation.pptx` (7 min) | Part 3 |

---

## Running & Deploying `app/`

```bash
cd app
npm install
npm run dev      # http://localhost:3000
```

Verification and deployment commands:

```bash
npm run check    # lint + typecheck + unit tests + production build
vercel --prod    # deploy to https://planplayground.vercel.app
```

> [!NOTE]
> For Blackboard submission, zip the deliverables as `undergraduate-team4-final.zip` (excluding `app/node_modules/`, `app/.next/`, `app/.vercel/`, and `app/.env.local`).
