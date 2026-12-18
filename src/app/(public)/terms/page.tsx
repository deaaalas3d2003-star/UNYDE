import { getTranslations } from "next-intl/server";
import { LegalDoc } from "@/components/legal/legal-doc";

export async function generateMetadata() {
  const t = await getTranslations("legal.terms");
  return { title: t("title") };
}

export default function Page() {
  return <LegalDoc doc="terms" />;
}
