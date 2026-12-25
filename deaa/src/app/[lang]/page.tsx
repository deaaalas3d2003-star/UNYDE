import { notFound } from "next/navigation";
import { HomeHero } from "@/components/home/home-hero";
import { HomeWorks } from "@/components/home/home-works";
import { PageShell } from "@/components/page-shell";
import { homeWorks, projects } from "@/content/projects";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const shown = homeWorks
    .map((s) => projects.find((p) => p.slug === s))
    .filter((p): p is (typeof projects)[number] => !!p?.cutout);
  return (
    <PageShell variant="home">
      <HomeHero dict={dict} locale={lang} />
      {shown.length > 0 && <HomeWorks projects={shown} locale={lang} t={dict.home.works} />}
    </PageShell>
  );
}
