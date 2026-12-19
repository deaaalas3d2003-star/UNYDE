# UNYDE security

## Principles

- The server decides. Role, ownership and course membership are always read from the database session, never from anything the browser sends.
- Every mutation is a Server Action or route handler that re-authenticates, validates input with zod and re-checks permission.
- Uploaded files are untrusted until validated, moderated and served safely.
- Secrets live only in server environment variables; `.env.example` holds placeholders. Nothing secret is prefixed `NEXT_PUBLIC_` (only the public VAPID key is).

## Authentication and sessions

| Control | Implementation |
| --- | --- |
| Passwords | Better Auth (scrypt hashing), 8–128 characters |
| Student sign-in | University ID (validated against `STUDENT_ID_PATTERN`) or email + password |
| Professor sign-up | Only email domains in `PROFESSOR_EMAIL_DOMAINS`; account starts **unverified** and gets no course access until an admin verifies it **and** approves a course claim |
| Roles | `role`, `status` and other privileged fields are `input: false`; they can only be set by server code |
| Sessions | Database sessions (14 days), HTTP-only cookies; read from the DB on every request (no cookie cache), so suspension or role change applies immediately. Suspending a user deletes their sessions |
| Two-step verification | Optional for every account (Settings): an authenticator app (TOTP) plus 10 single-use backup codes, shown once. Turning it on or off needs the password; turning it on needs a working code first. After the password, sign-in asks for a code (10 attempts per 5 min per IP; the account locks for 15 min after 5 wrong codes). "Trust this device" skips the code for 30 days on that browser. Admins see a warning until they turn it on; it is **not yet enforced** for admins |
| Password reset | Single-use expiring token by email; the response does not reveal whether an account exists |
| Rate limits | Sign-in: 10/min per endpoint (Better Auth), plus 20 per 5 min per IP and 8 per 5 min per identifier. Sign-up: 5 per 10 min per IP. Reset: 5 per 15 min. Uploads, reports, claims, transcripts, password change, copyright and AI also have limits (see `src/actions/*`) |

## Authorization (tested in `tests/integration/permissions.test.ts`)

| Resource | Rule |
| --- | --- |
| Course | Admin: all. Professor: only courses with an approved claim while verified. Student: only courses in their plan |
| Material | Admin: all. Uploader: own upload unless removed. Others: only `approved` + `shared` materials of a course they can open |
| AI retrieval | SQL filter: same course, `approved`, `shared`, extraction `ready` (see AI_RAG.md) |
| Practice | Correct answers and explanations are never sent before an attempt; grading happens on the server. AI-generated questions are private to their owner |
| Professor analytics | Aggregates only, with at least 5 distinct students behind each figure. No names, IDs or question text |
| Admin area | `requireUser({ roles: ["admin"] })` on every page and `assertUser(["admin"])` in every admin action. Admins cannot suspend, demote or delete themselves |

## File uploads

1. Size limit (`MAX_UPLOAD_MB`, default 25 MB) and empty-file check.
2. Extension allow-list: PDF, PPTX, DOCX, TXT for materials; PDF, PNG, JPG for transcripts.
3. **Magic-byte check**: the content must match the extension. The browser's MIME type is ignored.
4. Office files: must be a valid ZIP with the right main part. **Macro-enabled files are rejected**, and so are zip bombs (more than 200 MB uncompressed).
5. TXT must be valid UTF-8 without NUL bytes.
6. Optional ClamAV scan (`CLAMAV_ADDRESS`). Without it, files are marked **"not scanned"** and moderators see that. Infected files cannot be approved.
7. Files are stored outside `public/`, under random keys, never by original name.
8. Downloads use short-lived **HMAC-signed URLs bound to the user and file**. The route verifies the signature (constant-time) **and re-runs the permission check**. Responses carry `Cache-Control: private, no-store`, `nosniff`, a safe `Content-Disposition` and a CSP: `sandbox; default-src 'none'` for everything except PDFs, which get `default-src 'none'; object-src 'self'` because browsers refuse to render PDFs in a sandbox.
9. Student uploads stay **pending** and visible only to their uploader until an admin approves them. Only approved files are indexed for the AI.
10. Transcripts are visible only to admins and are deleted from storage as soon as they are reviewed.

## AI-specific risks

- **Prompt injection**: source excerpts are wrapped in `<source>` tags and the system prompt says to treat them as data. The model has no tools and no access to other data; the worst case is a bad answer in that student's chat, which the student can report.
- **Fabricated citations**: impossible by construction. Citations are rebuilt from retrieved database rows and invalid markers are removed (tested).
- **Cost abuse**: daily per-student limit (admin-configurable), 8 requests/min per user, 2,000-character questions, and no model call when nothing relevant is retrieved.
- **Data exposure**: the model only ever receives excerpts from approved, shared files of the student's own course, plus that student's own recent messages in the thread.

## Web hardening

- **Content-Security-Policy on every page**, with a fresh nonce per request: `script-src 'self' 'nonce-…' 'strict-dynamic'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'self'`, plus `upgrade-insecure-requests` when `APP_URL` is HTTPS. Styles allow `'unsafe-inline'` (used by the UI library); scripts do not. The full test suite runs under this policy.
- Client IP for rate limits is read from `X-Forwarded-For`, counting `TRUSTED_PROXY_HOPS` entries from the right, so a value the client adds itself is ignored (tested).
- Security headers on every response: `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, and a restrictive `Permissions-Policy`.
- AI answers are rendered by a small Markdown renderer that builds React elements and never injects HTML, so model output cannot run scripts or create links (tested).
- Server Actions are protected by Next.js origin checks; Better Auth checks the origin on auth endpoints.
- The service worker never caches authenticated pages or API responses.
- An audit log records security-relevant actions: sign-up, moderation, verification, role and status changes, deletions and academic data edits.

## Known gaps (to address before a public launch)

- **`TRUSTED_PROXY_HOPS` must match your deployment** (default 1 proxy). If it is wrong, IP-based limits can be bypassed or can group users together; per-account limits still apply.
- Styles in the page CSP allow `'unsafe-inline'`.
- **No malware scanning** unless ClamAV is configured.
- **No email verification gate**: email is used for recovery. Students identify with their university ID, which is not checked against the university's systems (that would need a university integration).
- **Two-step verification is optional**, even for admins. Turn it on for every admin account and keep the admin list small.
- The test-only switch `UNYDE_DISABLE_AUTH_RATE_LIMIT=1` is honored only when the database name ends in `_test`, so it has no effect on a real deployment.

## Reporting a vulnerability

Please email the UNYDE administrator (the address configured as `ADMIN_EMAIL`) with steps to reproduce. Do not include real student data in reports.
