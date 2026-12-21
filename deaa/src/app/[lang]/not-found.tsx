import Link from "next/link";
import { lang as rootLang } from "next/root-params";
import { Arrow } from "@/components/arrow";
import { PageShell } from "@/components/page-shell";
import { isLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n";

export default async function NotFound() {
  const raw = await rootLang();
  const locale: Locale = raw && isLocale(raw) ? raw : "en";
  const dict = getDictionary(locale);
  const t = dict.notFound;
  return (
    <PageShell>
      <div className="panel glass notfound" data-fx>
        <p className="notfound__code latin" aria-hidden="true">
          {t.code}
        </p>
        <h1 className="phead__title">{t.title}</h1>
        <p className="phead__intro">{t.body}</p>
        <Link href={`/${locale}`} className="btn btn--solid">
          {t.home}
          <Arrow size={16} className="flip-rtl" />
        </Link>
      </div>
    </PageShell>
  );
}
