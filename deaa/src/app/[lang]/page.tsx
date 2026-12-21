import { notFound } from "next/navigation";
import { HomeHero } from "@/components/home/home-hero";
import { PageShell } from "@/components/page-shell";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  return (
    <PageShell locale={lang} dict={dict} variant="home">
      <HomeHero dict={dict} locale={lang} />
    </PageShell>
  );
}
