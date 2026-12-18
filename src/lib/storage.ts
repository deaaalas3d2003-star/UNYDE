import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "@/lib/env";

/**
 * Private file storage (local-disk driver). Files are never served directly:
 * downloads go through /api/files/* which re-checks permissions and requires
 * a short-lived HMAC signature bound to the requesting user.
 * Swap this module for an S3-compatible driver in production (DEPLOYMENT.md).
 */
const KEY_RE = /^(materials|transcripts)\/\d{4}\/[0-9a-f-]{36}\.(pdf|pptx|docx|txt|png|jpg)$/;
const root = () => path.resolve(env.STORAGE_DIR);

function resolveKey(key: string) {
  if (!KEY_RE.test(key)) throw new Error("Invalid storage key");
  const full = path.resolve(root(), key);
  if (!full.startsWith(root() + path.sep)) throw new Error("Invalid storage key");
  return full;
}

export async function putFile(bucket: "materials" | "transcripts", data: Buffer, ext: string) {
  const key = `${bucket}/${new Date().getUTCFullYear()}/${randomUUID()}.${ext}`;
  const full = resolveKey(key);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, data, { mode: 0o600 });
  return key;
}

export async function getFile(key: string) {
  return readFile(resolveKey(key));
}

export async function deleteFile(key: string) {
  await rm(resolveKey(key), { force: true });
}

function sign(payload: string) {
  return createHmac("sha256", env.FILE_SIGNING_SECRET).update(payload).digest("base64url");
}

export function signFileUrl(kind: "material" | "transcript", id: string, userId: string, ttlSeconds = 300) {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const sig = sign(`${kind}:${id}:${userId}:${exp}`);
  return `/api/files/${kind}/${id}?exp=${exp}&sig=${sig}`;
}

export function verifyFileSignature(kind: string, id: string, userId: string, exp: string | null, sig: string | null) {
  if (!exp || !sig) return false;
  const expNum = Number(exp);
  if (!Number.isFinite(expNum) || expNum < Math.floor(Date.now() / 1000)) return false;
  const expected = Buffer.from(sign(`${kind}:${id}:${userId}:${expNum}`));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** Pseudonymous, stable per-user hash for analytics (not reversible without the secret). */
export function actorHash(userId: string) {
  return createHmac("sha256", env.FILE_SIGNING_SECRET).update(`analytics:${userId}`).digest("hex").slice(0, 32);
}
