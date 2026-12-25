import { MIN_FILL_MS, normalize, validate, type ContactInput } from "@/lib/contact";
import { contactConfigured as isConfigured } from "@/lib/contact-server";

/**
 * Contact form endpoint.
 *
 * Delivery goes through Resend's HTTP API (no SDK needed). Without
 * RESEND_API_KEY the endpoint answers 503 "not_configured" and the form tells
 * the visitor to use email or WhatsApp: it never pretends a message was sent.
 *
 * Spam protection: a hidden honeypot field, a minimum fill time, a same-origin
 * check, a body size cap and a per-IP rate limit (in memory: best effort on
 * serverless, where each instance keeps its own count).
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY = 20_000;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return false;
}

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

async function deliver(input: ContactInput) {
  const to = process.env.CONTACT_TO_EMAIL || "deaa.alasad.nft@gmail.com";
  const from = process.env.CONTACT_FROM_EMAIL || "DEAA Website <onboarding@resend.dev>";
  const endpoint = process.env.RESEND_API_URL || "https://api.resend.com/emails";
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;font-size:15px;line-height:1.6;color:#111">
      <p style="margin:0 0 16px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#666">New message from the DEAA® website</p>
      <p><strong>Name:</strong> ${escapeHtml(input.name)}<br/>
      <strong>Email:</strong> ${escapeHtml(input.email)}<br/>
      <strong>Subject:</strong> ${escapeHtml(input.subject)}</p>
      <div style="white-space:pre-wrap;border-top:1px solid #eee;padding-top:16px">${escapeHtml(input.message)}</div>
    </div>`;
  const text = `New message from the DEAA® website\n\nName: ${input.name}\nEmail: ${input.email}\nSubject: ${input.subject}\n\n${input.message}`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: input.email,
      subject: `[DEAA®] ${input.subject}`,
      html,
      text,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error("[contact] delivery failed", res.status, detail.slice(0, 300));
    return false;
  }
  return true;
}

export async function POST(request: Request) {
  // Same-origin only.
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) return json({ error: "forbidden" }, 403);
    } catch {
      return json({ error: "forbidden" }, 403);
    }
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY) return json({ error: "too_large" }, 413);

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
    if (!body || typeof body !== "object") throw new Error("not an object");
  } catch {
    return json({ error: "bad_request" }, 400);
  }

  // Bots: answer as if it worked, deliver nothing.
  const startedAt = Number(body.startedAt);
  const tooFast = !Number.isFinite(startedAt) || Date.now() - startedAt < MIN_FILL_MS;
  if ((typeof body.company === "string" && body.company.length > 0) || tooFast) {
    return json({ ok: true });
  }

  const input = normalize(body);
  const errors = validate(input);
  if (Object.keys(errors).length > 0) return json({ error: "invalid", fields: errors }, 400);

  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (rateLimited(ip)) return json({ error: "rate_limited" }, 429);

  if (!isConfigured()) return json({ error: "not_configured" }, 503);

  const ok = await deliver(input).catch((err) => {
    console.error("[contact] delivery error", err);
    return false;
  });
  return ok ? json({ ok: true }) : json({ error: "send_failed" }, 502);
}
