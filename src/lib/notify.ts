import "server-only";
// web-push is an ES module with named exports only (no default export).
import * as webpush from "web-push";
import { createTranslator } from "next-intl";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { env, features } from "@/lib/env";
import { sendEmail } from "@/lib/email";
import { loadMessages } from "@/i18n/request";
import type { Locale } from "@/i18n/config";

export type NotificationType =
  | "claim_approved"
  | "claim_rejected"
  | "professor_verified"
  | "professor_rejected"
  | "material_approved"
  | "material_rejected"
  | "material_removed"
  | "transcript_verified"
  | "transcript_rejected"
  | "report_resolved"
  | "new_material";

let vapidReady = false;
function ensureVapid() {
  if (!vapidReady && features.push) {
    webpush.setVapidDetails(env.VAPID_SUBJECT, env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
    vapidReady = true;
  }
}

/** In-app notification + email + web push (each respecting user preferences). */
export async function notify(input: {
  userId: string;
  type: NotificationType;
  params?: Record<string, string>;
  link?: string;
}) {
  const params = input.params ?? {};
  await db.insert(schema.notifications).values({
    userId: input.userId,
    type: input.type,
    params,
    link: input.link ?? null,
  });

  const recipient = await db.query.user.findFirst({ where: eq(schema.user.id, input.userId) });
  if (!recipient) return;
  const prefs = await db.query.studentProfiles.findFirst({
    where: eq(schema.studentProfiles.userId, input.userId),
  });
  const locale: Locale = recipient.locale ?? "ar";
  const t = createTranslator({ locale, messages: await loadMessages(locale), namespace: "common.notifications" });
  const title = t(`${input.type}.title`, params);
  const body = t(`${input.type}.body`, params);
  const url = input.link ? new URL(input.link, env.APP_URL).toString() : env.APP_URL;

  // Out-of-app channels are best-effort: the in-app notification is already
  // saved, and a mail or push failure must never undo the action that caused it.
  if (prefs?.notifyEmail ?? true) {
    try {
      await sendEmail({ to: recipient.email, subject: `UNYDE — ${title}`, text: `${body}\n\n${url}` });
    } catch (err) {
      console.error("[notify] email failed", err);
    }
  }

  if (features.push && (prefs?.notifyPush ?? true)) {
    try {
      ensureVapid();
    } catch (err) {
      console.error("[notify] push not configured correctly", err);
      return;
    }
    const subs = await db.query.pushSubscriptions.findMany({
      where: eq(schema.pushSubscriptions.userId, input.userId),
    });
    await Promise.all(
      subs.map(async (s) => {
        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            JSON.stringify({ title, body, url: input.link ?? "/" }),
            { TTL: 60 * 60 * 24 },
          );
        } catch (err) {
          const status = (err as { statusCode?: number }).statusCode;
          // Subscription expired or revoked → remove it.
          if (status === 404 || status === 410) {
            await db.delete(schema.pushSubscriptions).where(eq(schema.pushSubscriptions.id, s.id));
          }
        }
      }),
    );
  }
}
