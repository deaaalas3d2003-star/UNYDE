import { getTranslations } from "next-intl/server";
import { WifiOff } from "lucide-react";
import { Logo } from "@/components/brand";

export async function generateMetadata() {
  const t = await getTranslations("legal.offline");
  return { title: t("title") };
}

/** Cached by the service worker and shown when a navigation fails offline. No user data here. */
export default async function OfflinePage() {
  const t = await getTranslations("legal.offline");
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="max-w-sm space-y-5 text-center">
        <Logo className="justify-center" />
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-surface-2 text-muted"><WifiOff className="size-6" aria-hidden /></div>
        <h1 className="text-xl font-semibold">{t("title")}</h1>
        <p className="text-sm text-muted">{t("body")}</p>
        <a href="/home" className="inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">{t("retry")}</a>
      </div>
    </main>
  );
}
