# Deploying UNYDE

UNYDE is one Node.js app plus PostgreSQL. It needs no hosted backend service.

## Option A: Docker (recommended)

Tested here: the image builds, the stack starts, migrations run, the first admin is created, the health check passes, and a restart keeps the data and skips the seed.

Requirements: a Linux server with Docker and the Compose plugin, about 2 GB RAM and 10 GB of disk, plus a domain name pointing at the server.

```bash
git clone … && cd UNYDE
cp .env.production.example .env.production
#   fill in: POSTGRES_PASSWORD, APP_URL, BETTER_AUTH_SECRET, FILE_SIGNING_SECRET,
#   ADMIN_EMAIL, ADMIN_PASSWORD (and ANTHROPIC_API_KEY, SMTP_URL when you have them)
#   generate secrets with: openssl rand -base64 32
chmod 600 .env.production
docker compose --env-file .env.production up -d --build
curl -s http://127.0.0.1:3000/api/health
```

Pass `--env-file .env.production` to **every** `docker compose` command (`logs`, `ps`, `restart`, `down`), because Compose reads `POSTGRES_PASSWORD` from it.

On every start, the app container:

1. applies database migrations;
2. runs the seed **only on an empty database**, creating the structure, the demo academic data and the first admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD`;
3. starts on port 3000, bound to `127.0.0.1` only.

The embedding model is baked into the image, so the first start needs no model download. Data lives in two named volumes, `db-data` (PostgreSQL) and `app-data` (uploaded files). `docker compose down -v` **deletes them**.

Malware scanning: add `CLAMAV_ADDRESS=clamav:3310` to `.env.production`, then start with `--profile scan`. ClamAV needs about 1.5 GB of RAM and downloads virus signatures on first start. ClamAV was **not** tested in this environment.

### HTTPS with Caddy

Caddy gets and renews the certificate automatically. `/etc/caddy/Caddyfile`:

```
unyde.example.com {
	request_body {
		max_size 26MB
	}
	reverse_proxy 127.0.0.1:3000 {
		flush_interval -1
	}
}
```

`flush_interval -1` streams chat answers without buffering. Caddy appends the real client address to `X-Forwarded-For`, which matches `TRUSTED_PROXY_HOPS=1`.

### Health check

`GET /api/health` returns `200` when the database answers, and `503` when it does not. It also reports which optional services are configured (`ai: live|demo`, `email: smtp|outbox_only`, `push`, `malwareScan`), and never their values. Docker uses it as the container health check.

## Option B: Without Docker

Requirements:

- Node.js 22+ and about 1 GB RAM for the app (the local embedding model uses about 200–300 MB).
- PostgreSQL 16+ with the `vector` and `pg_trgm` extensions.
- A persistent disk for `STORAGE_DIR` (uploaded files) and `EMBEDDINGS_CACHE_DIR` (model cache).
- HTTPS in front (a reverse proxy such as Caddy or nginx).

### Steps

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

After the first sign-in as admin, change the admin password in Settings and **turn on two-step verification** (Settings → Two-step verification). The admin overview shows a warning until you do.

## Environment

All variables are documented in [.env.example](.env.example). The ones you must set for production:

| Variable | Notes |
| --- | --- |
| `DATABASE_URL` | Use a dedicated role that owns only this database |
| `APP_URL` | Public HTTPS URL, used for auth origin checks and email links |
| `BETTER_AUTH_SECRET`, `FILE_SIGNING_SECRET` | 32+ random bytes each (`openssl rand -base64 32`). **Changing `FILE_SIGNING_SECRET` resets analytics pseudonyms** |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | First admin. The seed runs only on an empty database (it skips if data exists), so set these before the first `db:seed` |
| `TRUSTED_PROXY_HOPS` | How many reverse proxies sit in front of the app (default `1`). The client IP used for rate limits is read that many entries from the right of `X-Forwarded-For`. Use `0` only when nothing is in front, and then `X-Real-IP` is used if present |

Optional services. Each has an honest fallback when unset:

| Service | Variables | Without it |
| --- | --- | --- |
| Live AI (Anthropic) | `ANTHROPIC_API_KEY`, `AI_MODEL`, `AI_EFFORT` | Demo mode: real retrieval, no generation, clearly labeled |
| Email | `SMTP_URL`, `EMAIL_FROM` | Emails are logged in Admin → Email outbox and **not sent**. Password reset by email does not work |
| Web push | `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Push is unavailable. Generate keys with `npx web-push generate-vapid-keys` |
| Malware scanning | `CLAMAV_ADDRESS` (host:port of `clamd`) | Files are marked "not scanned" for moderators |

## Reverse proxy

- Terminate TLS and forward to `localhost:3000`.
- Each proxy must add the address it received the request from to `X-Forwarded-For` (Caddy does this by default; in nginx, `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`), and `TRUSTED_PROXY_HOPS` must equal the number of proxies. Then a client cannot fake its address. A CDN in front of your proxy counts as one more hop.
- Allow request bodies up to `MAX_UPLOAD_MB` plus about 1 MB (for example `client_max_body_size 26m;`).
- Don't buffer the chat stream: disable proxy buffering for `/api/courses/` (`proxy_buffering off;`).

## Backups

Back up both, at the same time:

```bash
pg_dump -Fc unyde > unyde-$(date +%F).dump
tar czf storage-$(date +%F).tgz "$STORAGE_DIR"
# Docker:
docker compose --env-file .env.production exec -T db pg_dump -Fc -U unyde unyde > unyde-$(date +%F).dump
docker run --rm -v unyde_app-data:/data -v "$PWD":/backup busybox tar czf /backup/storage-$(date +%F).tgz /data
```

Restore with `pg_restore -d unyde …` and extract the storage archive to the same `STORAGE_DIR`. Backups contain personal data: encrypt them and restrict access (see PRIVACY.md).

## Updating

```bash
# Docker (migrations run automatically on start)
git pull && docker compose --env-file .env.production up -d --build
# Without Docker
git pull && npm ci && npm run db:migrate && npm run build && restart
```

## Replacing demo data with official data

UNYDE never invents official data. When you have the official study plan:

1. Fill in a copy of `data/official-plan.template.json`. [data/README.md](data/README.md) explains the format, and every file must name its source.
2. Check it: `npm run data:import -- data/FILE.json`. This reports every problem (unknown courses, prerequisite cycles, missing source) and changes nothing.
3. Import it: `npm run data:import -- data/FILE.json --apply`. The import is all or nothing, it is recorded in the audit log, and the plan shows students an "Official plan" badge with its source.
4. When every specialization has an official plan, remove the demo data: `npm run data:remove-demo` (check), then `npm run data:remove-demo -- --apply`. This removes demo courses, plans, lectures (and their files) and demo accounts. Real students on a demo plan move to the official plan of their specialization, or are asked to choose their program again.

With Docker, run the same commands inside the app container:
`docker compose --env-file .env.production run --rm -v "$PWD/data:/app/data:ro" --entrypoint npm app run data:import -- data/FILE.json`

Small corrections can also be made in **Admin → Academic data**. Marking a course "verified" there requires a source note.

## Production checklist

- [ ] `NODE_ENV=production`, HTTPS, `APP_URL` correct
- [ ] Strong unique secrets; `.env.production` (or `.env.local`) readable only by the app user
- [ ] `SEED_DEMO_ACCOUNTS` not set (demo passwords are public)
- [ ] SMTP configured (needed for password reset)
- [ ] `TRUSTED_PROXY_HOPS` matches the number of proxies in front of the app
- [ ] Admin two-step verification turned on
- [ ] Official data imported with sources, then demo data removed
- [ ] `/api/health` monitored (for example by an uptime checker)
- [ ] Backups scheduled and a restore tested
- [ ] Privacy policy and terms reviewed by a lawyer
- [ ] ClamAV configured if students can upload
- [ ] Anthropic data-retention settings reviewed if live AI is enabled
