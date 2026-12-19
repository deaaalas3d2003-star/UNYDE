# UNYDE product audit

**Date:** 2026-12-19 · **Scope:** the production app (`src/`, Next.js) and the student prototype (`prototype/`).
**Method:** code inspection, the existing automated test suites (unit and integration 98/98, end-to-end 42/42), and a browser walk-through of every prototype screen in Arabic and English at 1440 px and 390 px. No real users were observed, so none of the findings below are user research.

## 1. What exists today

| Part | State | Evidence |
| --- | --- | --- |
| Production app | 41 routes covering students, professors and admins; Arabic RTL and English LTR | `src/app` |
| Academic engine | Degree plan with AND, "any N of" and co-requisite rules, progress, locked and available states | `src/lib/academic`, unit tests |
| AI tutor | Course-scoped retrieval over approved files only; mandatory citations that cannot point at pages that don't exist; refusal when the files don't contain the answer. **Live generation has never run**, because no API key was available | `src/lib/rag`, integration tests |
| Trust and safety | Moderation queue, reports, copyright requests, professor verification, course claims, audit log, rate limits, page CSP, optional two-step verification | `SECURITY.md` |
| Deployment | Docker image and Compose stack tested; health check; official-data importer that requires a source | `DEPLOYMENT.md` |
| Prototype | Front-end-only student experience on demo data: dashboard, degree map, courses, materials, simulated chat, practice, search, profile and settings | `prototype/`, about 1,600 lines |
| Data | 36 tables. Universities, faculties and specializations are already separate entities | `src/db/schema.ts` |

## 2. Strengths worth keeping

1. **Honesty is built into the product.** Demo data, simulated AI and unscanned files are labelled everywhere, and tested. This is a real trust advantage over generic AI study tools.
2. **The degree map is the most distinctive screen.** No mainstream study app shows a student's whole degree as an interactive prerequisite graph that updates with their progress.
3. **Source-grounded AI with refusal** is the right foundation for the "AI tutor that doesn't make things up" promise.
4. **Moderation and verification already exist**, so a community layer can be built on working governance.
5. **True bilingual support.** The interface text is complete in both languages, and a test checks the two stay in step.

## 3. UX problems

| # | Problem | Where | Severity |
| --- | --- | --- | --- |
| U1 | Nothing pulls a student back daily. The app is opened only for a specific need, such as the plan or a lecture | Both | High |
| U2 | Students cannot reach other students or professors. Help means a report or an AI question; there are no people | Both | High |
| U3 | No time dimension: no timetable, deadlines, exam dates or semester planning. Students plan by semester; the app plans by "year" | Both | High |
| U4 | The prototype has no sign-in screen. The production app's sign-in is functional but plain | Prototype, app | Medium |
| U5 | On phones, the degree map starts half-visible, and its zoom buttons cover course cards | Prototype | Medium |
| U6 | The dashboard repeats numbers (progress ring, stat cards and progress bar all show progress) | Prototype | Low |
| U7 | Course pages put four tabs at equal weight. The two most used, Materials and AI, are not emphasized | Both | Low |
| U8 | The professor experience is a work queue: upload, claim, insights. Professors get nothing for themselves (reach, reputation, saved time) | App | High |

## 4. UI problems

| # | Problem |
| --- | --- |
| V1 | **Two visual systems.** The prototype (`prototype/styles.css`) and the app (`src/app/globals.css` and `components/ui`) define colours, radii and components separately. Any redesign has to be done twice unless they share one design system |
| V2 | The navy and indigo palette reads "corporate dashboard" more than "student life". The founder has now sent a softer, brighter reference image |
| V3 | Card-heavy layouts: most screens are grids of bordered cards with the same weight, so nothing leads the eye |
| V4 | Empty, loading and error states exist in the app but are thin in the prototype (only chat loading and a few empty states) |

## 5. Missing features (relative to the master vision)

Social feed, communities, Q&A with accepted answers, follows, mentions, blocking and muting, a timetable, tasks and deadlines, semester planning, flashcards, career and opportunities, university pages, professor public profiles, a multi-university experience, subscriptions and payments, and data export.

## 6. Technical weaknesses

| # | Weakness | Consequence |
| --- | --- | --- |
| T1 | **The prototype is separate vanilla JavaScript.** It reuses no code from the app | Every prototype screen will be rebuilt later. Prototyping new pillars (social, professor) there doubles the cost |
| T2 | **No tenant boundary.** Universities exist as rows, but authorization is checked per course and per role, not per university. Admins are global | A second university cannot be onboarded safely until tenant scoping exists in queries and in the admin role |
| T3 | Live AI is untested against the real model | Quality, latency and cost per student are unknown, so pricing can't be set responsibly yet |
| T4 | No background job system. Extraction, embedding and email run inline or best-effort | A fan-out feed, notifications and digests will need a queue |
| T5 | Search is PostgreSQL trigram plus vectors | Fine for one university; it needs review at multi-university scale |
| T6 | No OCR. Scanned PDFs are invisible to the AI | Many real lecture files are scans |

## 7. Growth opportunities (hypotheses, not validated)

- **Course-level communities** are the natural unit: every student already has 5–7 courses, and each course is a ready-made group.
- **Q&A tied to course materials** ("question about Lecture 3, slide 12") makes answers reusable by next year's students, so the content keeps its value.
- **Professors as anchors.** One active professor brings a whole class. Their incentive has to be saved time, not "engagement".
- **Campus ambassadors** at one university before any second university.

## 8. Commercial opportunities (hypotheses, not validated)

- A student premium tier for heavier AI use (AI is the main variable cost).
- Department or university licences for verified pages, announcements and aggregated insights.
- Verified internship listings paid by employers.

None is validated. Willingness to pay has not been tested with a single student, professor or university.

## 9. Proposed transformations, in priority order

1. **One design system for both codebases**, then the visual redesign the founder asked for (see the design-direction preview).
2. **Move the prototype onto the real component library** (React, Tailwind and the app's `components/ui`), so prototype screens become production screens instead of throwaway work. This fixes T1 and V1.
3. **Course communities and Q&A** as the first social pillar. Build them on the existing course permissions and moderation, prototype first.
4. **A semester and time layer:** timetable, deadlines, exam dates, and semester planning on the degree map.
5. **Professor value:** announcements, an FAQ built from aggregated questions, AI-drafted practice from their own files, all under their control.
6. **Tenant scoping (T2)** before a second university.
7. **Run live AI with a real key** to measure quality and cost before any pricing.

Detailed reasoning, tiers and the decisions that need the founder are in [UNYDE_VISION_AND_STRATEGY.md](UNYDE_VISION_AND_STRATEGY.md).
