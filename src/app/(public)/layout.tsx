import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/brand";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { Button } from "@/components/ui/button";
import { SiteFooter } from "@/components/site-footer";
import { getCurrentUser, homePathFor } from "@/lib/session";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("landing.nav");
  const tc = await getTranslations("common.nav");
  const user = await getCurrentUser();
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">
        {tc("skipToContent")}
      </a>
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link href="/" aria-label="UNYDE"><Logo /></Link>
          <div className="flex items-center gap-2">
            <LocaleSwitcher />
            {user ? (
              <Button asChild size="sm"><Link href={user.onboardingCompleted ? homePathFor(user.role) : "/onboarding"}>{t("openApp")}</Link></Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex"><Link href="/sign-in">{t("signIn")}</Link></Button>
                <Button asChild size="sm"><Link href="/sign-up">{t("getStarted")}</Link></Button>
              </>
            )}
          </div>
        </div>
      </header>
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
