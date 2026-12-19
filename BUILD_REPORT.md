# UNYDE: build report (V1)

**Date:** 2026-12-18 · **Branch:** `claude/optimistic-hamilton-toou6b`

## Summary

V1 of UNYDE is built from the approved Product Decision Record and runs fully locally: Next.js 16 plus PostgreSQL. It covers the student, professor and administrator experiences in Arabic and English. All 17 required journeys pass automated end-to-end tests in both languages.

The AI tutor is implemented end to end:
- extraction, chunking and local multilingual embeddings;
- course-scoped retrieval that only uses approved files;
- grounded prompting with mandatory citations;
- citation resolution that cannot fabricate pages;
- refusal when the files don't contain the answer.

Because no Anthropic API key was available during the build, live generation was **not** exercised. The app runs in an honest, clearly labeled **demo mode** that shows the real retrieved passages. The generation path is tested with a fake model.

## Test results (final run)

| Suite | Result |
| --- | --- |
| TypeScript (`tsc --noEmit`) | ✅ no errors |
| ESLint | ✅ no errors or warnings |
| Unit (8 files) | ✅ 60 / 60 passed |
| Integration (3 files, real PostgreSQL + embeddings) | ✅ 29 / 29 passed |
| End-to-end (Playwright, production build) | ✅ 36 / 36 passed: 17 journeys × Arabic and English, staff flows, security, responsive (3 sizes × 2 languages) |
| Production build (`next build`) | ✅ succeeds (run by the e2e suite) |

A mutation check confirmed that the RAG isolation tests are meaningful: removing the `status = 'approved'` filter from retrieval makes three tests fail.

### Bugs found by testing and fixed

1. **Web push crashed in production builds.** `web-push` has no default export, so `setVapidDetails` was undefined after bundling. Every action that sends a notification failed, including admin approvals. Fixed with a namespace import. Email and push are now best-effort, so a delivery failure can never undo an admin decision.
2. **The admin email outbox could expose password-reset links.** Bodies are never shown; only recipient, subject and status.
3. **Synchronous state updates in effects** (report dialog, settings) were refactored to `useSyncExternalStore` or action wrappers.
4. **The test-only rate-limit switch** could in theory have been left on in production. It is now honored only when the database name ends in `_test`.

## Delivered

**Students**
- Sign-up with university ID; onboarding.
- Degree plan with prerequisites: AND, "any N of" and co-requisites, with progress and locked/available states.
- Course pages, materials library with viewer and extracted text, uploads with moderation.
- AI tutor with citations and refusals; practice with server grading, explanations and source links.
- Search, notifications, profile with transcript upload, settings (language, theme, AI language, notifications, password, account deletion).

**Professors**
- University-email sign-up with admin verification.
- Course claims, material uploads.
- Anonymous insights with a 5-student threshold.

**Administrators**
- Overview with service status.
- Content moderation (with scan status and extraction preview), professor verification, course claims.
- Transcript review (the file is deleted after review), reports, copyright requests.
- Users: suspend, role and deletion.
- Academic data: course editing, a source note required for "verified", prerequisite groups with a cycle check.
- AI limits and estimated costs, audit log, email outbox.

**Platform**
- Bilingual RTL/LTR interface; light and dark themes.
- PWA with offline page; legal pages (drafts); copyright form.
- Signed private file delivery; audit logging; rate limits.

**Documentation**
- README, PRODUCT_DECISION_RECORD, ARCHITECTURE, DATABASE, AI_RAG, SECURITY, PRIVACY, DEPLOYMENT, TESTING, this report, and `.env.example`.

## Honest limitations

| Limitation | Impact | What's needed |
| --- | --- | --- |
| No Anthropic API key during the build | Live answers and AI question generation untested against the real model | Add `ANTHROPIC_API_KEY`, then review real answers for quality and citation behavior |
| All academic data is demo data | Plans, courses, prerequisites and lectures are not official | Import the official study plans with `npm run data:import` (source required), then `npm run data:remove-demo` |
| No SMTP configured | Emails are logged, not sent; password reset by email doesn't work | Configure `SMTP_URL` |
| No ClamAV | Uploads are "not scanned" (other validation still applies) | Run `clamd` and set `CLAMAV_ADDRESS` |
| No OCR | Scanned PDFs can't be read or searched by the AI | OCR in a later version |
| Live AI answer quality, push delivery, real-browser PDF rendering | Not verifiable here | Manual check before launch (see TESTING.md) |
| Two-step verification is optional, even for admins | An admin account protected only by a password | Turn it on for every admin (the admin overview warns until you do) |
| Legal pages are drafts | Not legal advice | Lawyer review |
| Student IDs aren't checked against the university | Anyone can register with a well-formed ID | A university integration, or transcript verification (available) |

## Deployment readiness (second round, 2026-12-19)

Added after V1, to make the app ready to run on a server:

| Area | What was added | How it was checked |
| --- | --- | --- |
| Packaging | `Dockerfile` (embedding model baked in), `docker-compose.yml` (PostgreSQL + pgvector, app, optional ClamAV), entrypoint that migrates and seeds only an empty database, `.env.production.example` | Built and run here: health `ok`, admin sign-in in a browser, restart keeps data |
| Health check | `GET /api/health`: database status and which optional services are configured, never their values | Docker health check, manual |
| Page CSP | A per-request nonce, `strict-dynamic`, `object-src 'none'`, `frame-ancestors 'self'` | Full e2e suite runs under it; no console errors in the Docker check |
| Client IP | `TRUSTED_PROXY_HOPS`: a value the client puts in `X-Forwarded-For` is ignored | Unit test |
| Two-step verification | Authenticator app plus backup codes for any account; lockout after 5 wrong codes; admin warning banner | 6 e2e tests |
| Official data | `npm run data:import` (validation, required source, cycle check, all or nothing, audit log, plans never overwritten), `data/official-plan.template.json`, `npm run data:remove-demo`; the plan page shows "Official plan" and its source | 8 integration tests |

Final run after this round: unit and integration **98 / 98**, end-to-end **42 / 42**, TypeScript and ESLint clean.

## Running it

See [README.md](README.md). In short: `npm install` → configure `.env.local` → `npm run db:migrate` → `npm run db:seed` → `npm run dev`.

## Suggested next steps

1. Add the API key and do a guided quality review of live answers in both languages.
2. Load the official study plans for Business Administration and Hotel Management, with sources.
3. Configure SMTP and ClamAV; deploy behind HTTPS (DEPLOYMENT.md checklist).
4. Run a pilot with a small group of students and one or two professors, and collect reports.
5. Next version: OCR, required two-step verification for admins, more faculties.
