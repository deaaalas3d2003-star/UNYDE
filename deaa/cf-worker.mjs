// Cloudflare entry for DEAA's portfolio (the second address). Films answer
// byte ranges, so the scenes bar can jump inside a film as it does on
// Vercel; everything else goes to the Next.js worker that OpenNext builds.
// @ts-ignore: made by `npm run cf:build`
import handler from "./.open-next/worker.js";

export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";

async function film(request, env) {
  const res = await env.ASSETS.fetch(new Request(request.url, { method: "GET" }));
  if (!res.ok) return res;
  const headers = new Headers(res.headers);
  headers.set("Accept-Ranges", "bytes");
  const m = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (!m) return new Response(request.method === "HEAD" ? null : res.body, { status: 200, headers });
  const body = await res.arrayBuffer();
  const size = body.byteLength;
  let start = m[1] === "" ? Math.max(0, size - Number(m[2])) : Number(m[1]);
  let end = m[1] !== "" && m[2] !== "" ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (start >= size || start > end) {
    headers.set("Content-Range", `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(request.method === "HEAD" ? null : body.slice(start, end + 1), { status: 206, headers });
}

export default {
  async fetch(request, env, ctx) {
    if (new URL(request.url).pathname.endsWith(".mp4")) return film(request, env);
    return handler.fetch(request, env, ctx);
  },
};
