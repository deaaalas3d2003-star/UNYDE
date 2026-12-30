// Cloudflare (the second address, for networks that cut off vercel.app).
// Built with `npm run cf:build`; Vercel ignores this file. The pages and
// share pictures made at build time are served as they are (read-only
// cache in the static assets): every page here is made at build time.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

export default defineCloudflareConfig({ incrementalCache: staticAssetsIncrementalCache });
