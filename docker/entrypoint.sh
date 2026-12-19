#!/bin/sh
# Applies migrations, seeds an empty database once, then starts UNYDE.
set -e
echo "→ applying database migrations"
npx tsx scripts/migrate.ts
if [ -n "$ADMIN_EMAIL" ] && [ -n "$ADMIN_PASSWORD" ]; then
  echo "→ seeding (skipped automatically if the database already has data)"
  npx tsx --conditions=react-server scripts/seed.ts
else
  echo "→ ADMIN_EMAIL / ADMIN_PASSWORD not set: skipping seed"
fi
echo "→ starting UNYDE on port ${PORT:-3000}"
exec npx next start -p "${PORT:-3000}"
