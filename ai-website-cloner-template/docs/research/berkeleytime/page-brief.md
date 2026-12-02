# Berkeleytime Catalog — Page Brief

## Source-to-Local Route Map
| Source URL | Local Route | Primary File |
|---|---|---|
| `https://berkeleytime.com/catalog` | `/catalog` (and `/` renders Catalog) | `src/app/catalog/page.tsx`, `src/app/page.tsx` |
| `https://berkeleytime.com/catalog/:year/:semester/:subject/:courseNumber/:number/:sessionId` | `/catalog/[...slug]` | `src/app/catalog/[...slug]/page.tsx` |
| `https://berkeleytime.com/schedules` | `/schedules` (signed-out hero + footer, and signed-in hero + semester cards + `Create a schedule` modal) | `src/app/schedules/page.tsx` |
| `https://berkeleytime.com/schedules/:scheduleId` | `/schedules/[scheduleId]` (full-viewport custom-header schedule editor with `Schedule` & `Calendar` tabs, `Add class` sidebar + `See details` drawer, `Add event`, `Generate`, `Clone`, `.ics` `Export`, `Share`) | `src/app/schedules/[scheduleId]/page.tsx` |
| `https://berkeleytime.com/schedules/:scheduleId/compare` | `/schedules/[scheduleId]/compare` (50/50 split schedule comparison view) | `src/app/schedules/[scheduleId]/compare/page.tsx` |
| `https://berkeleytime.com/gradtrak` | `/gradtrak` (redirects to `/gradtrak/dashboard`) | `src/app/gradtrak/page.tsx` |
| `https://berkeleytime.com/gradtrak/dashboard` | `/gradtrak/dashboard` (full-bleed GradTrak 4-year planner with `400px` collapsible requirements sidebar, `Semesters` board, toolbar popovers, inline `+ Add Class`, `400px` `Create Custom Class` drawer, `Bookmarks` drawer, `Overview` & `Labels` modals) | `src/app/gradtrak/dashboard/page.tsx` |
| `https://berkeleytime.com/grades` | `/grades` (top 4-dropdown selector bar with `By Instructor`/`By Semester` mode swap, up to 4 comparable course cards with Eye/Trash/selection, multi-series grouped bar chart, right DataBoard with live hover percentile calculation, URL `?input=...` sync, CalAnswers attribution) | `src/app/grades/page.tsx` |
| `https://berkeleytime.com/enrollment` | `/enrollment` (collapsible `248px` left sidebar with Class -> auto-opening Semester -> `Add course`/`Already added`, prepended course comparison cards with focus dimming & Edit/Delete, multi-series step-line chart with vertical gradients, `Show phases` & `Show as student count` switches, on-curve circular capacity-change markers + tooltips, URL `?input=...` sync) | `src/app/enrollment/page.tsx` |
| Out-of-scope nav destinations (Clubs, Feedback form, Curated Classes) | External links to `https://berkeleytime.com/...` | `src/components/sites/berkeleytime/Navbar.tsx` |

## Asset Mapping
| Source URL | Local Path | Verified Type |
|---|---|---|
| `https://berkeleytime.com/favicon.png` | `public/sites/berkeleytime/favicon.png` | `image/png` (2,185 bytes) |
| `https://rsms.me/inter/inter.css` | `next/font/google` (`Inter` with OpenType stylistic sets `cv05`, `cv06`, `cv12`, `cv13`, `ss07`) | Webfont |
| Inline Iconoir SVGs | `src/components/sites/berkeleytime/icons.tsx` | Inline SVG |

## Visual & Layout Structure
- **Sticky Header (`89px` with banner, `57px` without)**:
  - Top banner (`32px`, desktop only): `#f5f5f5` light / `#09090b` dark, italic *"new"* emphasis, `Provide Feedback` link, dismissible `×` button.
  - Main navbar (`56px`, `12px` padding, `1px` bottom border): `Berkeleytime` wordmark (`24px`, weight `580`), nav items (`Catalog` active with bottom blue bar, `Scheduler`, `Gradtrak`, `Grades`, `Enrollment`, `Clubs` + `#6366f1` `NEW` pill), theme menu (`Light` / `Dark` / `System`), primary blue `Sign in ->` button. Below `992px`: hamburger toggle + full-screen mobile menu overlay.
- **3-Column Desktop Workspace (`>= 1150px`)**:
  - **Filter Sidebar (`340px` fixed, right border)**: `Filters` + `Clear`, Sort select + asc/desc toggle (`44x44`), `Semester` (24 terms), searchable `Department` (109 UC Berkeley departments), multi-select `Requirements`, multi-select `Class Level`, dual-thumb `Units` slider (`0`–`5+`), `Day and Time` (`M..Su` pills + `Start` to `End` 30-min dropdowns).
  - **Course List Column (`384px` fixed, right border)**: Sticky `48px` search input with blue `2px` focus ring & AI Search sparks button, scrollable class cards (`16px` padding, `8px` radius, `10px` gap, grade on right, enrolled %, units, `Rsvd` badge, star rating count).
  - **Course Detail Pane (`flex: 1`, centered max-width `960px` on wide viewports)**: Empty canvas before selection; when a course is selected: heading (`SUBJECT NUM` + muted `#01`), 4 icon action buttons, subtitle, metrics row (`% enrolled (wl.)`, grade, units, `# CCN`, `Reserved Seating` popover), 5 tabs (`Overview`, `Sections`, locked `Ratings` with count pill, `Grades` interactive bar chart, `Enrollment` interactive step/line chart with phase markers & capacity delta indicators).
- **Responsive Modes**:
  - Semi-compact (`768px–1149px`): Filter sidebar toggles in-place inside the `384px` left panel via `Open Filters` / `Save Filters`.
  - Mobile (`< 768px`): Detail pane takes full width with `30px` left-edge `>` drawer trigger opening the full-width course list drawer (with `<` close handle and `Open Filters` button).

## Real Data Snapshot
Extracted live from `https://berkeleytime.com/api/graphql` (109 departments, 75 Spring 2027 courses, 25 Fall 2026 courses, and 35 complete class detail records with sections, grade distributions, enrollment histories, class notes, and reserved seat counts).
