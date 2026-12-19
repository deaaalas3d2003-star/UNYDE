# UNYDE

UNYDE is a bilingual (Arabic / English) learning platform for university students. It combines a personal degree plan, course pages with approved study materials, a course-scoped AI tutor that answers **only from approved course files and cites its sources**, practice questions, a professor portal with privacy-preserving analytics, and an administration area for moderation and verification.

> **Demo data notice.** The first release targets the Faculty of Business at Hashemite University (Business Administration and Hotel Management). All courses, plans, prerequisites and lecture files in the seed are **demonstration data written for UNYDE**. They are labeled "Demo" in the interface and are not official university information. An administrator can replace them with verified data and record the source.

## What works today

| Area | Status |
| --- | --- |
| Sign-up / sign-in (students with university ID + password, professors with university email) | Working, tested |
| Onboarding (language, program, year, completed courses) | Working, tested |
| Degree plan with prerequisites (AND / "any N of" groups, co-requisites), progress | Working, tested |
| Course pages, approved materials, PDF / PPTX / DOCX / TXT viewer with extracted text | Working, tested |
| Uploads with validation, moderation queue, signed private downloads | Working, tested |
| AI tutor: course-scoped retrieval, citations, refusal when the answer is absent | Working, tested with a mock model; **demo mode** without an API key |
| Practice questions (past-exam style seed questions, grading, explanations, source links) | Working, tested |
| AI question generation from course files | Implemented; needs an Anthropic API key (not available during the build, so not exercised against the live model) |
| Professor portal: course claims, materials, anonymous insights (≥ 5 students) | Working, tested |
| Admin: moderation, professor verification, claims, transcripts, reports, copyright, users, academic data, AI usage, audit log, email outbox | Working; main paths tested |
| Notifications: in-app | Working |
| Notifications: web push | Implemented; needs VAPID keys |
| Notifications: email | Implemented; needs SMTP. Without it, emails are **logged in the admin outbox and not sent** |
| PWA (installable, offline page) | Working |

See [BUILD_REPORT.md](BUILD_REPORT.md) for test results and the full list of known limitations.

## Quick start (local)

Requirements: Node.js 22+, PostgreSQL 16 with the `vector` (pgvector) and `pg_trgm` extensions.

```bash
# 1. Database (as a PostgreSQL superuser)
createuser unyde --pwprompt
createdb unyde -O unyde
psql -d unyde -c "CREATE EXTENSION IF NOT EXISTS vector; CREATE EXTENSION IF NOT EXISTS pg_trgm;"

# 2. Configuration
cp .env.example .env.local
#    fill in DATABASE_URL, BETTER_AUTH_SECRET, FILE_SIGNING_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
#    (generate secrets with: openssl rand -base64 32)

# 3. Install, migrate, seed
npm install
npm run db:migrate
npm run db:seed        # first run downloads the local embedding model (~120 MB)

# 4. Run
npm run dev            # http://localhost:3000
```

Sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`. With `SEED_DEMO_ACCOUNTS=true` (development only) the seed also creates:

| Role | Sign in with | Password |
| --- | --- | --- |
| Student | `2026001` | `Demo-Student-2026` |
| Professor | `prof.demo@unyde.local` | `Demo-Prof-2026` |

These demo passwords are public. Never enable `SEED_DEMO_ACCOUNTS` in production.

### Turning on the live AI

Without `ANTHROPIC_API_KEY`, the assistant runs in **demo mode**: retrieval and citations are real, but no answer is generated and the interface says so. To enable generation, set `ANTHROPIC_API_KEY` (and optionally `AI_MODEL`, `AI_EFFORT`). See [AI_RAG.md](AI_RAG.md).

### Running it on a server

The simplest way is Docker Compose: `cp .env.production.example .env.production`, fill it in, then `docker compose --env-file .env.production up -d --build`, with HTTPS in front (a Caddy example is included). See [DEPLOYMENT.md](DEPLOYMENT.md).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm run typecheck` | TypeScript check |
| `npm run db:migrate` | Apply migrations in `drizzle/` |
| `npm run db:seed` | Seed university structure, demo data and the first admin |
| `npm run db:reset` | Drop everything, migrate and seed (refuses in production) |
| `npm run data:import -- FILE.json [--apply]` | Check, then import, official academic data with its source ([data/README.md](data/README.md)) |
| `npm run data:remove-demo [-- --apply]` | Check, then remove, demo data once official data is in place |
| `npm run test:unit` | Unit tests (no database) |
| `npm run test:integration` | Integration tests (uses the separate `unyde_test` and `unyde_data_test` databases) |
| `npm run test:e2e` | End-to-end tests (production build on port 3100, `unyde_test` database) |

## Documentation

- [PRODUCT_DECISION_RECORD.md](PRODUCT_DECISION_RECORD.md): what was decided with the founder and why
- [ARCHITECTURE.md](ARCHITECTURE.md): stack, structure, request flow
- [DATABASE.md](DATABASE.md): schema and data rules
- [AI_RAG.md](AI_RAG.md): retrieval, grounding, citations, demo mode, costs
- [SECURITY.md](SECURITY.md): threat model and controls
- [PRIVACY.md](PRIVACY.md): personal data inventory and retention
- [DEPLOYMENT.md](DEPLOYMENT.md): production setup
- [TESTING.md](TESTING.md): how to run tests and what they cover
- [BUILD_REPORT.md](BUILD_REPORT.md): results, limitations and next steps
