# UNYDE architecture

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| App framework | Next.js 16 (App Router, React 19, Server Components, Server Actions) | One deployable app; server-side permission checks next to the data |
| Language | TypeScript (strict) | |
| Styling | Tailwind CSS v4, design tokens in `src/app/globals.css`, Radix UI primitives, lucide icons | Accessible primitives, RTL via logical properties (`ps-`, `me-`, `start`) |
| i18n | next-intl 4 without locale routing; `UNYDE_LOCALE` cookie; messages in `locales/{ar,en}/*.json` | Same URLs in both languages; `<html lang dir>` set per request |
| Database | PostgreSQL 16 + pgvector + pg_trgm, Drizzle ORM | One database for app data, full-text/trigram search and vectors |
| Auth | Better Auth (email + password, username plugin for student IDs), database sessions | Sessions are read from the DB on every request, so suspensions apply immediately |
| AI | Anthropic SDK (Claude), behind a small `LLMProvider` interface | Demo mode and tests swap the provider |
| Embeddings | Local `Xenova/multilingual-e5-small` via `@huggingface/transformers` | Free, private (no text leaves the server), Arabic + English |
| File parsing | `unpdf` (PDF), `jszip` (PPTX), `mammoth` (DOCX) | Pure JS, no native dependencies |
| Email / push | nodemailer (SMTP), web-push (VAPID) | Optional; degrade honestly when not configured |

The founder asked for a fully local setup with no hosted backend (no Supabase). Everything runs as one Node.js process plus PostgreSQL.

## Repository layout

```
src/
  app/                     Routes (App Router)
    (public)/              Landing, privacy, terms, copyright (no sign-in)
    (auth)/                Sign-in, sign-up, password reset, suspended
    (app)/                 Signed-in area: home, plan, courses/*, search, profile, settings,
                           notifications, my-uploads, professor/*, admin/*
    onboarding/            First-run setup
    api/auth/[...all]      Better Auth handler
    api/courses/[id]/chat  Streaming AI endpoint (NDJSON)
    api/files/[kind]/[id]  Signed, permission-checked file downloads
    manifest.ts, offline/  PWA
  actions/                 Server Actions (every mutation). Each one re-checks the session and role.
  components/              UI by feature (academic, ai, admin, course, practice, ...) and ui/ primitives
  db/                      Drizzle schema and client
  i18n/                    Locale resolution and message loading
  lib/
    academic/engine.ts     Pure degree-plan engine (prerequisites, progress, cycles)
    academic/queries.ts    Course access rules (canAccessCourse)
    courses/queries.ts     Material access rules (getMaterialForUser): the single permission rule
    files/                 Upload validation, text extraction, optional malware scan
    rag/                   Chunking, embeddings, indexing, retrieval
    ai/                    Provider, grounding prompts, citation resolution, chat turn, practice generation
    analytics.ts           Aggregated, thresholded professor insights
    storage.ts             Private file storage, signed URLs, pseudonymous hashes
    session.ts             getCurrentUser / requireUser
    audit.ts, notify.ts, email.ts, rate-limit.ts, settings.ts, env.ts
locales/{ar,en}/           Translations (12 namespaces, kept in parity by tests)
drizzle/                   SQL migrations
scripts/                   migrate, reset, seed, demo content
tests/                     unit, integration, e2e
public/                    Icons, service worker
```

## Request flow

1. **Every page in `(app)`** calls `requireUser({ roles })` on the server. The user and role come from the database session, never from the request body or a client cookie value.
2. **Reads** go through query helpers that encode permissions: `canAccessCourse` (admin: all courses; professor: only approved claims while verified; student: only courses in their plan) and `getMaterialForUser` (approved and shared, or the user's own upload, or admin).
3. **Writes** go through Server Actions. Each one validates input with zod, re-checks role and ownership, writes an audit log entry where relevant, and revalidates the affected pages.
4. **Files** are stored outside `public/` under `STORAGE_DIR` with random keys. Pages receive short-lived HMAC-signed URLs bound to the user. The download route verifies the signature and re-runs the permission check.
5. **AI chat**: `POST /api/courses/:id/chat` → session and course access check → rate limit and daily quota → `runChatTurn` (retrieval → relevance gate → model or demo → citation resolution) → NDJSON stream to the browser.

## Rendering choices

- Cache Components are disabled (`cacheComponents: false`). Nearly every screen is per-user, so dynamic rendering avoids accidentally caching one user's data.
- The service worker never caches authenticated pages or API responses. It only serves the offline page and static assets.
- Arabic is the default for Arabic browsers. Direction (`rtl` / `ltr`) is set on `<html>`, and components use logical CSS properties so one layout serves both languages.

## Extension points

- **AI provider**: implement `LLMProvider` (`src/lib/ai/provider.ts`).
- **Storage**: `src/lib/storage.ts` is a small local-disk driver; replace `putFile`, `getFile` and `deleteFile` for S3-compatible storage.
- **Subscriptions**: `user.subscription_tier` exists (always `free` in V1) for future plans.
- **More universities / faculties**: the schema is multi-university. Add them through the admin academic screens or the seed.
