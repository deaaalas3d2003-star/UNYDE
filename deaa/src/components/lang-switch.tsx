"use client";

import { LOCALE_COOKIE, type Locale } from "@/i18n/config";

/** Link to the same page in the other language; remembers the choice in a cookie. */
export function LangSwitch({
  locale,
  href,
  label,
  title,
  className,
}: {
  locale: Locale;
  href: string;
  label: string;
  title: string;
  className?: string;
}) {
  const next: Locale = locale === "en" ? "ar" : "en";
  return (
    <a
      href={href}
      hrefLang={next}
      lang={next}
      className={className}
      onClick={() => {
        document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
      }}
    >
      <span className="sr-only">{title}</span>
      <span aria-hidden="true">{label}</span>
    </a>
  );
}
