import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/brand";
import { LocaleSwitcher } from "@/components/locale-switcher";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("landing");
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-navy p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden
          className="pointer-events-none absolute -end-32 -top-32 size-[28rem] rounded-full bg-[radial-gradient(circle,rgba(129,116,242,0.35),transparent_65%)]"
        />
        <Link href="/" className="relative w-fit">
          <Logo />
        </Link>
        <div className="relative max-w-md space-y-4">
          <p className="text-3xl font-semibold leading-tight">{t("hero.title")}</p>
          <p className="text-white/70">{t("hero.subtitle")}</p>
        </div>
        <ul className="relative grid gap-3 text-sm text-white/80">
          {(["plan", "ai", "practice"] as const).map((k) => (
            <li key={k} className="flex items-center gap-3">
              <span className="size-1.5 rounded-full bg-accent" aria-hidden />
              {t(`features.${k}.title`)}
            </li>
          ))}
        </ul>
      </aside>
      <main id="main" className="flex flex-col">
        <div className="flex items-center justify-between p-4 lg:justify-end">
          <Link href="/" className="lg:hidden">
            <Logo />
          </Link>
          <LocaleSwitcher />
        </div>
        <div className="flex flex-1 items-start justify-center px-4 pb-12 pt-4 sm:items-center">
          <div className="w-full max-w-md animate-slide-up">{children}</div>
        </div>
      </main>
    </div>
  );
}
