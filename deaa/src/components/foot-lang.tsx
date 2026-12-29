"use client";

import { usePathname } from "next/navigation";
import { isLocale, type Locale } from "@/i18n/config";
import { LangSwitch } from "./lang-switch";

/** The language switch at the foot of every page: the same page in the other language. */
export function FootLang({ locale, text, title }: { locale: Locale; text: string; title: string }) {
  const parts = (usePathname() ?? "/").split("/");
  if (isLocale(parts[1] ?? "")) parts.splice(1, 1);
  const rest = parts.join("/");
  const other: Locale = locale === "en" ? "ar" : "en";
  return (
    <LangSwitch
      locale={locale}
      href={`/${other}${rest === "/" ? "" : rest}`}
      label={text}
      title={title}
      className="navlang navlangfoot sitefoot__btn"
    />
  );
}
