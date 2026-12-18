export const locales = ["ar", "en"] as const;
export type Locale = (typeof locales)[number];
export const LOCALE_COOKIE = "UNYDE_LOCALE";

export function isLocale(value: unknown): value is Locale {
  return value === "ar" || value === "en";
}

export function dirOf(locale: Locale) {
  return locale === "ar" ? "rtl" : "ltr";
}

/** Suggest a default from the device's Accept-Language header. */
export function localeFromAcceptLanguage(header: string | null): Locale {
  if (!header) return "ar";
  const first = header
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { tag: tag.toLowerCase(), q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q)
    .find((p) => p.tag.startsWith("ar") || p.tag.startsWith("en"));
  return first?.tag.startsWith("en") ? "en" : "ar";
}

export const namespaces = [
  "common",
  "landing",
  "auth",
  "onboarding",
  "student",
  "course",
  "ai",
  "practice",
  "professor",
  "admin",
  "settings",
  "legal",
] as const;
