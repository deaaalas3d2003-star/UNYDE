# Deploying UNYDE

UNYDE is one Node.js app plus PostgreSQL. It needs no hosted backend service.

## Requirements

- Node.js 22+ and about 1 GB RAM for the app (the local embedding model uses about 200–300 MB).
- PostgreSQL 16+ with the `vector` and `pg_trgm` extensions.
- A persistent disk for `STORAGE_DIR` (uploaded files) and `EMBEDDINGS_CACHE_DIR` (model cache).
- HTTPS in front (a reverse proxy such as Caddy or nginx).

## Steps

```bash
# 1. Database (superuser once)
psql -c "CREATE ROLE unyde LOGIN PASSWORD '…';"
psql -c "CREATE DATABASE unyde OWNER unyde;"
psql -d unyde -c "CREATE EXTENSION IF NOT EXISTS vector; CREATE EXTENSION IF NOT EXISTS pg_trgm;"

# 2. App
git clone … && cd UNYDE
npm ci
cp .env.example .env.local     # or provide the variables through your process manager
#   set NODE_ENV=production, APP_URL=https://your-domain, strong secrets,
#   ADMIN_EMAIL / ADMIN_PASSWORD, and leave SEED_DEMO_ACCOUNTS unset
npm run db:migrate
npm run db:seed                # creates the structure, demo academic data and the first admin
npm run build
npm start                      # port 3000; run under systemd, pm2 or a container
```

After the first sign-in as admin, change the admin password in Settings.

## Environment

All variables are documented in [.env.example](.env.example). The ones you must set for production:

| Variable | Notes |
| --- | --- |
| `DATABASE_URL` | Use a dedicated role that owns only this database |
| `APP_URL` | Public HTTPS URL, used for auth origin checks and email links |
| `BETTER_AUTH_SECRET`, `FILE_SIGNING_SECRET` | 32+ random bytes each (`openssl rand -base64 32`). **Changing `FILE_SIGNING_SECRET` resets analytics pseudonyms** |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | First admin. The seed runs only on an empty database (it skips if data exists), so set these before the first `db:seed` |

Optional services. Each has an honest fallback when unset:

| Service | Variables | Without it |
| --- | --- | --- |
| Live AI (Anthropic) | `ANTHROPIC_API_KEY`, `AI_MODEL`, `AI_EFFORT` | Demo mode: real retrieval, no generation, clearly labeled |
| Email | `SMTP_URL`, `EMAIL_FROM` | Emails are logged in Admin → Email outbox and **not sent**. Password reset by email does not work |
| Web push | `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Push is unavailable. Generate keys with `npx web-push generate-vapid-keys` |
| Malware scanning | `CLAMAV_ADDRESS` (host:port of `clamd`) | Files are marked "not scanned" for moderators |

## Reverse proxy

- Terminate TLS and forward to `localhost:3000`.
- **Overwrite** `X-Forwarded-For` with the real client address (for example `proxy_set_header X-Forwarded-For $remote_addr;` in nginx). Do not append to a client-supplied value, or IP rate limits can be bypassed.
- Allow request bodies up to `MAX_UPLOAD_MB` plus about 1 MB (for example `client_max_body_size 26m;`).
- Don't buffer the chat stream: disable proxy buffering for `/api/courses/` (`proxy_buffering off;`).

## Backups

Back up both, at the same time:

```bash
pg_dump -Fc unyde > unyde-$(date +%F).dump
tar czf storage-$(date +%F).tgz "$STORAGE_DIR"
```

Restore with `pg_restore -d unyde …` and extract the storage archive to the same `STORAGE_DIR`. Backups contain personal data: encrypt them and restrict access (see PRIVACY.md).

## Updating

```bash
git pull && npm ci && npm run db:migrate && npm run build && restart
```

## Replacing demo data with official data

Use **Admin → Academic data** to edit courses, credit hours and prerequisites. Switching a course to "verified" requires a source note, such as the official study plan document and its year. Demo lectures can be removed in **Admin → Content moderation**. Never import official data without a source.

## Production checklist

- [ ] `NODE_ENV=production`, HTTPS, `APP_URL` correct
- [ ] Strong unique secrets; `.env.local` readable only by the app user
- [ ] `SEED_DEMO_ACCOUNTS` not set (demo passwords are public)
- [ ] SMTP configured (needed for password reset)
- [ ] Reverse proxy overwrites `X-Forwarded-For`
- [ ] Backups scheduled and a restore tested
- [ ] Privacy policy and terms reviewed by a lawyer
- [ ] ClamAV configured if students can upload
- [ ] Anthropic data-retention settings reviewed if live AI is enabled
