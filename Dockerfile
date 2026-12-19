# UNYDE production image (Debian, because onnxruntime needs glibc).
FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Build-time placeholders only; real values are provided at runtime.
RUN DATABASE_URL=postgres://build:build@localhost:5432/build \
    BETTER_AUTH_SECRET=build-time-placeholder-not-a-secret \
    FILE_SIGNING_SECRET=build-time-placeholder-not-a-secret \
    npm run build
# Bake the embedding model into the image.
RUN EMBEDDINGS_CACHE_DIR=/app/.cache/models DATABASE_URL=postgres://x@localhost/x \
    BETTER_AUTH_SECRET=build-time-placeholder-not-a-secret FILE_SIGNING_SECRET=build-time-placeholder-not-a-secret \
    npx tsx --conditions=react-server scripts/warm-models.ts

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 NPM_CONFIG_UPDATE_NOTIFIER=false PORT=3000 \
    STORAGE_DIR=/data/storage EMBEDDINGS_CACHE_DIR=/app/.cache/models
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/* \
 && mkdir -p /data/storage && chown -R node:node /data
COPY --from=build --chown=node:node /app /app
USER node
VOLUME ["/data"]
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD curl -fsS "http://localhost:${PORT}/api/health" || exit 1
ENTRYPOINT ["/app/docker/entrypoint.sh"]
