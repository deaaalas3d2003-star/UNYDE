import { getTranslations } from "next-intl/server";
import { Alert } from "@/components/ui/misc";

type Section = { h: string; p: string[] };

export async function LegalDoc({ doc }: { doc: "privacy" | "terms" }) {
  const t = await getTranslations("legal");
  const sections = t.raw(`${doc}.sections`) as Section[];
  return (
    <article className="mx-auto max-w-3xl space-y-8 px-4 py-12">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight">{t(`${doc}.title`)}</h1>
        <Alert tone="warning">{t("draftNotice")}</Alert>
      </header>
      {sections.map((s) => (
        <section key={s.h} className="space-y-2">
          <h2 className="text-lg font-semibold">{s.h}</h2>
          {s.p.map((para) => (
            <p key={para} className="leading-7 text-muted">{para}</p>
          ))}
        </section>
      ))}
    </article>
  );
}
