import { notFound } from "next/navigation";
import { PageShell } from "@/components/page-shell";
import { ContactSection } from "@/components/sections/contact-section";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { buildMetadata } from "@/lib/metadata";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);
  return buildMetadata(lang, "/contact", {
    title: t.meta.contact,
    description: t.meta.contactDescription,
  });
}

export default async function ContactPage({
  params,
}: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <PageShell>
      <ContactSection lang={lang} />
    </PageShell>
  );
}
