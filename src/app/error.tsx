"use client";
import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("common");
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="grid min-h-[60dvh] place-items-center px-4">
      <div className="max-w-sm space-y-4 text-center">
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-danger-soft text-danger"><AlertTriangle className="size-6" aria-hidden /></div>
        <h1 className="text-xl font-semibold">{t("states.error")}</h1>
        <p className="text-sm text-muted">{t("states.errorBody")}</p>
        {error.digest ? <p className="font-mono text-xs text-muted" dir="ltr">ref: {error.digest}</p> : null}
        <Button onClick={reset}>{t("actions.retry")}</Button>
      </div>
    </main>
  );
}
