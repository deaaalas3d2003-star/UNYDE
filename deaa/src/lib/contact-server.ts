import "server-only";

/** True when the contact form can actually deliver messages. */
export function contactConfigured() {
  return Boolean(process.env.RESEND_API_KEY);
}
