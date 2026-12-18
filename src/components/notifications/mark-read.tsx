"use client";
import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { CheckCheck } from "lucide-react";
import { markNotificationsReadAction } from "@/actions/profile";
import { Button } from "@/components/ui/button";

export function MarkAllRead() {
  const t = useTranslations("common.actions");
  const [pending, start] = useTransition();
  return (
    <Button variant="secondary" size="sm" disabled={pending} onClick={() => start(async () => void (await markNotificationsReadAction()))}>
      <CheckCheck aria-hidden />
      {t("markAllRead")}
    </Button>
  );
}
