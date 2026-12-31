import { notFound } from "next/navigation";
import { PageShell } from "@/components/page-shell";
import { WorkSection } from "@/components/sections/work-section";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { buildMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]/work">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);
  return buildMetadata(lang, "/work", {
    title: t.meta.work,
    description: t.meta.workDescription,
  });
}

export default async function WorkPage({ params }: PageProps<"/[lang]/work">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <PageShell>
      <WorkSection lang={lang} />
    </PageShell>
  );
}
