import "server-only";
import nodemailer from "nodemailer";
import { db, schema } from "@/db";
import { env, features } from "@/lib/env";
import { eq } from "drizzle-orm";

let transport: ReturnType<typeof nodemailer.createTransport> | null = null;

/**
 * Every email is recorded in `email_outbox`. Without SMTP configured the row
 * stays `logged` — it is NOT delivered, and the admin UI says so.
 */
export async function sendEmail(input: { to: string; subject: string; text: string }) {
  const [row] = await db
    .insert(schema.emailOutbox)
    .values({ to: input.to, subject: input.subject, body: input.text, status: "logged" })
    .returning({ id: schema.emailOutbox.id });

  if (!features.smtp) return { delivered: false as const };

  try {
    transport ??= nodemailer.createTransport(env.SMTP_URL);
    await transport.sendMail({ from: env.EMAIL_FROM, to: input.to, subject: input.subject, text: input.text });
    await db.update(schema.emailOutbox).set({ status: "sent" }).where(eq(schema.emailOutbox.id, row.id));
    return { delivered: true as const };
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown error";
    await db
      .update(schema.emailOutbox)
      .set({ status: "failed", error: message.slice(0, 500) })
      .where(eq(schema.emailOutbox.id, row.id));
    return { delivered: false as const };
  }
}

/** Auth emails are bilingual so they are readable regardless of locale. */
export function bilingualEmail(ar: string, en: string) {
  return `${ar}\n\n────────────\n\n${en}\n\n— UNYDE`;
}
