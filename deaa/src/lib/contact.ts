/** Shared contact form rules: the browser and the server validate the same way. */

export const LIMITS = {
  name: { min: 2, max: 100 },
  email: { max: 200 },
  subject: { min: 2, max: 150 },
  message: { min: 10, max: 5000 },
} as const;

/** A form submitted faster than this after it rendered is treated as a bot. */
export const MIN_FILL_MS = 2500;

export type Field = "name" | "email" | "subject" | "message";
export type FieldError = { code: "required" } | { code: "invalidEmail" } | { code: "tooShort"; min: number } | { code: "tooLong"; max: number };

export interface ContactInput {
  name: string;
  email: string;
  subject: string;
  message: string;
}

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;

export function normalize(raw: Record<string, unknown>): ContactInput {
  const s = (v: unknown) => (typeof v === "string" ? v : "").replace(/\u0000/g, "").trim();
  return {
    name: s(raw.name).replace(/\s+/g, " "),
    email: s(raw.email).toLowerCase(),
    subject: s(raw.subject).replace(/[\r\n]+/g, " "),
    message: s(raw.message).replace(/\r\n/g, "\n"),
  };
}

export function validate(input: ContactInput): Partial<Record<Field, FieldError>> {
  const errors: Partial<Record<Field, FieldError>> = {};
  const len = (f: Field, min?: number, max?: number) => {
    const v = input[f];
    if (!v) return (errors[f] = { code: "required" });
    if (min && [...v].length < min) return (errors[f] = { code: "tooShort", min });
    if (max && [...v].length > max) return (errors[f] = { code: "tooLong", max });
  };
  len("name", LIMITS.name.min, LIMITS.name.max);
  if (!input.email) errors.email = { code: "required" };
  else if (input.email.length > LIMITS.email.max) errors.email = { code: "tooLong", max: LIMITS.email.max };
  else if (!EMAIL_RE.test(input.email)) errors.email = { code: "invalidEmail" };
  len("subject", LIMITS.subject.min, LIMITS.subject.max);
  len("message", LIMITS.message.min, LIMITS.message.max);
  return errors;
}
