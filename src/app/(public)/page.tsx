import Link from "next/link";
import { getTranslations } from "next-intl/server";
import {
  BookOpenCheck,
  Bot,
  FileCheck2,
  GitBranch,
  Languages,
  Presentation,
  Quote,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default async function LandingPage() {
  const t = await getTranslations("landing");
  const features = [
    ["plan", GitBranch],
    ["ai", Bot],
    ["practice", BookOpenCheck],
    ["materials", FileCheck2],
    ["professors", Presentation],
    ["bilingual", Languages],
  ] as const;

  return (
    <>
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-40 mx-auto h-[32rem] max-w-4xl bg-[radial-gradient(ellipse_at_center,rgba(85,70,232,0.16),transparent_65%)]" />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 pb-20 pt-16 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:pt-24">
          <div className="space-y-6">
            <p className="inline-flex rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted">{t("hero.eyebrow")}</p>
            <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">{t("hero.title")}</h1>
            <p className="max-w-xl text-lg leading-relaxed text-muted">{t("hero.subtitle")}</p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg"><Link href="/sign-up">{t("hero.cta")}</Link></Button>
              <Button asChild size="lg" variant="secondary"><Link href="/sign-in">{t("hero.secondary")}</Link></Button>
            </div>
            <p className="text-xs text-muted">{t("pilot")}</p>
          </div>

          {/* Product preview: a grounded answer with its citation */}
          <div className="rounded-xl border border-border bg-surface p-5 shadow-raised" aria-hidden>
            <div className="mb-4 flex items-center gap-2 text-xs text-muted">
              <Bot className="size-4 text-primary" /> UNYDE · DEMO-F101
            </div>
            <div className="ms-auto mb-3 w-fit max-w-[85%] rounded-lg rounded-se-sm bg-primary px-3.5 py-2.5 text-sm text-primary-foreground">
              {t("honest.example.question")}
            </div>
            <div className="max-w-[90%] space-y-3 rounded-lg rounded-ss-sm bg-surface-2 px-3.5 py-3 text-sm">
              <p>{t("honest.example.answer")}</p>
              <div className="flex items-start gap-2 rounded-md border border-border bg-surface p-2.5 text-xs text-muted">
                <Quote className="mt-0.5 size-3.5 shrink-0 text-primary" />
                <span dir="auto">[1] {t("honest.example.source")}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-surface/60">
        <div className="mx-auto max-w-6xl px-4 py-20">
          <h2 className="mb-10 text-2xl font-semibold tracking-tight sm:text-3xl">{t("features.title")}</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(([key, Icon]) => (
              <div key={key} className="rounded-lg border border-border bg-surface p-5 shadow-card">
                <div className="mb-4 grid size-10 place-items-center rounded-md bg-primary-soft text-primary">
                  <Icon className="size-5" aria-hidden />
                </div>
                <h3 className="font-semibold">{t(`features.${key}.title`)}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{t(`features.${key}.body`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-20 lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-2xl font-semibold tracking-tight">{t("honest.title")}</h2>
          <p className="leading-relaxed text-muted">{t("honest.body")}</p>
        </div>
        <div className="space-y-3">
          <h2 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <ShieldCheck className="size-6 text-success" aria-hidden /> {t("trust.title")}
          </h2>
          <ul className="space-y-2 text-muted">
            {(["privacy", "moderation", "rights"] as const).map((k) => (
              <li key={k} className="flex gap-2 leading-relaxed">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                {t(`trust.${k}`)}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="px-4 pb-20">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-5 rounded-xl bg-navy p-8 text-white sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <h2 className="text-2xl font-semibold">{t("cta.title")}</h2>
          <Button asChild size="lg" className="bg-white text-navy hover:bg-white/90">
            <Link href="/sign-up">{t("cta.button")}</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
