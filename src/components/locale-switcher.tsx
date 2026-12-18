"use client";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { Languages } from "lucide-react";
import { setLocaleAction } from "@/actions/preferences";
import { Button } from "@/components/ui/button";

export function LocaleSwitcher({ variant = "ghost" }: { variant?: "ghost" | "secondary" }) {
  const locale = useLocale();
  const t = useTranslations("common.language");
  const [pending, start] = useTransition();
  const next = locale === "ar" ? "en" : "ar";
  return (
    <Button
      variant={variant}
      size="sm"
      disabled={pending}
      onClick={() => start(() => setLocaleAction(next))}
      aria-label={`${t("label")}: ${t(next)}`}
      lang={next}
    >
      <Languages aria-hidden />
      {t(next)}
    </Button>
  );
}
