import { lang as rootLang } from "next/root-params";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/sections/footer";
import { isLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { Arrow } from "@/components/arrow";

export default async function NotFound() {
  const raw = await rootLang();
  const locale: Locale = raw && isLocale(raw) ? raw : "en";
  const dict = getDictionary(locale);
  const t = dict.notFound;
  const other = locale === "en" ? "ar" : "en";
  return (
    <>
      <Nav locale={locale} dict={dict} base={`/${locale}`} alternateHref={`/${other}`} />
      <main id="main" className="container notfound">
        <p className="notfound__code latin" aria-hidden="true">
          {t.code}
        </p>
        <h1 className="h2">{t.title}</h1>
        <p className="muted">{t.body}</p>
        <div>
          <a href={`/${locale}`} className="btn btn--primary">
            {t.home}
            <Arrow className="btn__arrow" />
          </a>
        </div>
      </main>
      <Footer dict={dict} base={`/${locale}`} />
    </>
  );
}
