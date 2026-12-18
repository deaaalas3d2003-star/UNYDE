import { getTranslations } from "next-intl/server";
import { CopyrightForm } from "@/components/legal/copyright-form";

export async function generateMetadata() {
  const t = await getTranslations("legal.copyright");
  return { title: t("title") };
}

export default async function CopyrightPage() {
  const t = await getTranslations("legal.copyright");
  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-12">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-muted">{t("intro")}</p>
      </header>
      <CopyrightForm />
    </div>
  );
}
