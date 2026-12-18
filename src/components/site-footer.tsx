import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/brand";

export async function SiteFooter() {
  const t = await getTranslations("common");
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Logo compact />
          <span>{t("tagline")}</span>
        </div>
        <nav className="flex flex-wrap gap-4">
          <Link href="/privacy" className="hover:text-foreground">{t("footer.privacy")}</Link>
          <Link href="/terms" className="hover:text-foreground">{t("footer.terms")}</Link>
          <Link href="/copyright" className="hover:text-foreground">{t("footer.copyright")}</Link>
        </nav>
      </div>
    </footer>
  );
}
