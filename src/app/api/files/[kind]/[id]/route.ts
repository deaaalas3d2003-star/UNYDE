import { eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { db, schema } from "@/db";
import { getCurrentUser } from "@/lib/session";
import { getFile, verifyFileSignature } from "@/lib/storage";
import { getMaterialForUser } from "@/lib/courses/queries";

/**
 * Private file download. Two independent checks, both required:
 *  1. a short-lived HMAC signature bound to THIS user (links can't be shared);
 *  2. the permission rule is evaluated again at download time (a file removed
 *     after the link was issued is no longer served).
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/files/[kind]/[id]">) {
  const { kind, id } = await ctx.params;
  const user = await getCurrentUser();
  if (!user || user.status !== "active") return new Response("Unauthorized", { status: 401 });
  const sp = req.nextUrl.searchParams;
  if ((kind !== "material" && kind !== "transcript") || !verifyFileSignature(kind, id, user.id, sp.get("exp"), sp.get("sig"))) {
    return new Response("Forbidden", { status: 403 });
  }

  let storageKey: string | null = null;
  let mime = "application/octet-stream";
  let filename = "file";
  if (kind === "material") {
    const m = await getMaterialForUser(user, id);
    if (!m) return new Response("Not found", { status: 404 });
    storageKey = m.storageKey;
    mime = m.mimeType;
    filename = m.originalFilename;
  } else {
    const t = await db.query.transcriptSubmissions.findFirst({ where: eq(schema.transcriptSubmissions.id, id) });
    if (!t || !t.storageKey || (user.role !== "admin" && t.userId !== user.id)) return new Response("Not found", { status: 404 });
    storageKey = t.storageKey;
    mime = t.mimeType ?? mime;
    filename = `transcript.${storageKey.split(".").pop()}`;
  }

  const data = await getFile(storageKey);
  // Only PDFs and images render inline; Office files always download.
  const inline = mime === "application/pdf" || mime === "image/png" || mime === "image/jpeg" || mime === "text/plain";
  const safeName = encodeURIComponent(filename.replace(/[\r\n"]/g, ""));
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": mime === "text/plain" ? "text/plain; charset=utf-8" : mime,
      "Content-Length": String(data.length),
      "Content-Disposition": `${inline && sp.get("download") !== "1" ? "inline" : "attachment"}; filename*=UTF-8''${safeName}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      // Uploaded files are untrusted: never let them run scripts in our origin.
      // (Browsers refuse to show PDFs in a sandboxed document, so PDFs get a
      // strict CSP without "sandbox"; their viewer runs outside our origin.)
      "Content-Security-Policy": mime === "application/pdf" ? "default-src 'none'; object-src 'self'" : "sandbox; default-src 'none'; style-src 'unsafe-inline'",
    },
  });
}
