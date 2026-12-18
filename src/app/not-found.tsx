import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Compass } from "lucide-react";
import { Logo } from "@/components/brand";
import { Button } from "@/components/ui/button";

export default async function NotFound() {
  const t = await getTranslations("common");
  return (
    <main className="grid min-h-[70dvh] place-items-center px-4">
      <div className="max-w-sm space-y-5 text-center">
        <Logo className="justify-center" />
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-surface-2 text-muted"><Compass className="size-6" aria-hidden /></div>
        <h1 className="text-xl font-semibold">{t("states.notFound")}</h1>
        <p className="text-sm text-muted">{t("states.notFoundBody")}</p>
        <Button asChild><Link href="/">{t("nav.home")}</Link></Button>
      </div>
    </main>
  );
}
