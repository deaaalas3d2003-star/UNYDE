import { notFound } from "next/navigation";
import { PageShell } from "@/components/page-shell";
import { AboutSection } from "@/components/sections/about-section";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { buildMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);
  return buildMetadata(lang, "/about", {
    title: t.meta.about,
    description: t.meta.aboutDescription,
  });
}

export default async function AboutPage({
  params,
}: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <PageShell>
      <AboutSection lang={lang} />
    </PageShell>
  );
}
