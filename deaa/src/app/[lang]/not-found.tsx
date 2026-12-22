import Link from "next/link";
import { lang as rootLang } from "next/root-params";
import { Arrow } from "@/components/arrow";
import { Logo3D } from "@/components/home/logo-3d";
import { PageShell } from "@/components/page-shell";
import { SplitText } from "@/components/split-text";
import { isLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n";

/**
 * A page that isn't there, in the site's own style: the metal logo floats
 * between the two fours (press it and it breaks apart), with the way back
 * home and to the work.
 */
export default async function NotFound() {
  const raw = await rootLang();
  const locale: Locale = raw && isLocale(raw) ? raw : "en";
  const dict = getDictionary(locale);
  const t = dict.notFound;
  return (
    <PageShell>
      <div className="panel glass notfound" data-fx>
        <div className="notfound__art" aria-hidden="true" dir="ltr">
          <span className="notfound__four latin">4</span>
          <Logo3D scope=".notfound" scatter={false} />
          <span className="notfound__four latin">4</span>
        </div>
        <p className="sr-only">{t.code}</p>
        <h1 className="phead__title">
          <SplitText text={t.title} by="letter" stagger={0.03} duration={1} delay={0.2} />
        </h1>
        <p className="phead__intro">{t.body}</p>
        <div className="notfound__links">
          <Link href={`/${locale}`} className="btn btn--solid">
            {t.home}
            <Arrow size={16} className="flip-rtl" />
          </Link>
          <Link href={`/${locale}/work`} className="btn">
            {t.work}
            <Arrow size={16} className="flip-rtl" />
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
