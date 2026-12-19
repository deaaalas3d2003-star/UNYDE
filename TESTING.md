# Testing UNYDE

| Suite | Command | Needs | What it covers |
| --- | --- | --- | --- |
| Unit | `npm run test:unit` | Nothing | Degree-plan engine, citation resolution, refusal detection, language detection, chunking, upload validation, signed URLs, pseudonyms, cost estimate, practice grading, safe answer rendering, translation parity |
| Integration | `npm run test:integration` | PostgreSQL `unyde_test` and `unyde_data_test` databases | RAG isolation and grounding with a fake LLM, demo mode, daily limit, course/material/practice permissions, analytics threshold, the official-data importer and demo-data removal |
| End-to-end | `npm run test:e2e` | PostgreSQL `unyde_test`, Chromium (Playwright) | The 17 required journeys in Arabic and English, staff flows, security over HTTP, two-step verification, the page CSP, responsive layouts |
| Types / lint | `npm run typecheck`, `npm run lint` | Nothing | |

`npm test` runs unit and integration together.

## Test database

Integration and e2e tests **never** use the development database. They reset, migrate and seed `unyde_test` before each run (`tests/support/global-setup.ts`, `tests/e2e/global-setup.ts`). Both refuse to reset a database whose name doesn't end in `_test`. `tests/integration/data-scripts.test.ts` uses its own `unyde_data_test` database, because removing demo data would break the other tests.

```bash
for db in unyde_test unyde_data_test; do
  createdb "$db" -O unyde
  psql -d "$db" -c "CREATE EXTENSION IF NOT EXISTS vector; CREATE EXTENSION IF NOT EXISTS pg_trgm;"
done
# optional: TEST_DATABASE_URL / DATA_TEST_DATABASE_URL=postgres://…
```

No test calls a real AI model or sends email. `ANTHROPIC_API_KEY` and `SMTP_URL` are blanked. The RAG tests inject a fake model through `setLLMForTesting`.

## End-to-end details

- Playwright builds the app (`next build`) and serves it on port 3100 with the test database and separate file storage (`.test-storage/`).
- The specs run in order with one worker because they build on each other:
  1. `journeys-1-student.spec.ts`: journeys 1–13 and 17, run once in **English** and once in **Arabic**, each with a new student.
  2. `journeys-2-staff.spec.ts`: professor registration, admin verification (15), course claim (14), claim approval, file approval making a student's upload visible to others (16), and the admin resolving the report (17).
  3. `security.spec.ts`: redirects for signed-out users, anonymous API rejection, signed file links bound to the user and tamper-proof, no chat outside the student's plan, security headers.
  4. `two-factor.spec.ts`: a professor turns on two-step verification with a code computed like an authenticator app (RFC 6238), then: password alone no longer signs in, a wrong code is refused, a correct code signs in, a backup code works only once, and turning it off restores password sign-in. It also checks that every page gets a CSP with a fresh nonce.
  5. `responsive.spec.ts`: phone (390 px), tablet (820 px) and desktop (1440 px) in both languages; no horizontal overflow on key pages, and navigation reachable.

| # | Required journey | Where |
| --- | --- | --- |
| 1 | Student registration | journeys-1 (ar, en) |
| 2 | Student onboarding | journeys-1 (ar, en) |
| 3 | Language switching | journeys-1 (ar, en): `lang` and `dir` change |
| 4 | Viewing degree plan | journeys-1 |
| 5 | Completing a course | journeys-1 |
| 6 | Unlocking a prerequisite-dependent course | journeys-1 (BA201 goes from locked to available; BA301 stays locked) |
| 7 | Opening a course | journeys-1 |
| 8 | Viewing approved materials | journeys-1, plus journeys-2 (a pending file is hidden from others) |
| 9 | Asking the AI a question | journeys-1 (demo mode; generation with a fake model is covered in integration) |
| 10 | Receiving source citations | journeys-1 (source link opens the exact page), integration (citation accuracy) |
| 11 | Receiving a no-source response | journeys-1, integration |
| 12 | Practicing a question | journeys-1 |
| 13 | Uploading student notes | journeys-1 |
| 14 | Professor claiming a course | journeys-2 |
| 15 | Administrator approving a professor | journeys-2 |
| 16 | Administrator approving a file | journeys-2 |
| 17 | Reporting inappropriate content | journeys-1 (report), journeys-2 (admin resolves it) |

## Docker

The image and the Compose stack were checked by hand: the image builds; the stack starts; migrations run; the first admin is created; `/api/health` returns `ok`; admin sign-in works in a browser with no CSP errors; and a restart keeps the data and skips the seed. To repeat this, follow DEPLOYMENT.md (Option A) with a throwaway `.env.production` and `APP_URL=http://localhost:3000`.

## Not covered by automated tests

- ClamAV scanning inside the Compose stack (the `scan` profile was not started here).
- Real Claude answers (no API key during development). Run a manual review of answer quality before launch.
- Real email delivery and web-push delivery (no SMTP or push service in the test environment).
- PDF rendering inside the viewer iframe (headless Chromium doesn't render PDFs). Check it manually in a real browser.
- Screen-reader behavior. Semantic roles and labels are used throughout and the e2e tests locate elements by role and accessible name, but no manual audit with NVDA or VoiceOver has been done.
