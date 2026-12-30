import Link from "next/link";
import { Arrow } from "@/components/arrow";
import { PageHead } from "@/components/page-shell";
import { Marquee } from "@/components/marquee";
import { Reveal } from "@/components/reveal";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n";

/**
 * The about section: its own page at /about, and one stretch of the
 * one-page home (with an id the bar links to, and an h2 title there).
 */
export function AboutSection({ lang, id }: { lang: Locale; id?: string }) {
  const level = id ? "h2" : "h1";
  const dict = getDictionary(lang);
  const t = dict.about;

  return (
    <div className="panel glass" data-fx id={id} data-section={id ? "" : undefined}>
      <div className="about">
        <div className="about__text">
          <PageHead level={level} title={t.title} />
          <Reveal>
            <p className="about__greeting">{t.greeting}</p>
            {t.paragraphs.map((p, i) => (
              <p key={i} className="about__p">
                {p}
              </p>
            ))}
          </Reveal>
        </div>
      </div>

      <Marquee items={t.interests.flatMap((g) => g.items)} />

      <section className="block path" aria-labelledby="path-title">
        <h2 id="path-title" className="eyebrow">
          <span className="eyebrow__dot" aria-hidden="true" />
          {t.path.title}
        </h2>
        <ol className="path__list">
          {t.path.items.map((item, i) => (
            <li key={item.title} className="path__item">
              <span className="path__num latin" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <h3>{item.title}</h3>
                <p>{item.place}</p>
              </div>
              <span className="path__meta">{item.meta}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="block langs" aria-labelledby="langs-title">
        <h2 id="langs-title" className="eyebrow">
          <span className="eyebrow__dot" aria-hidden="true" />
          {t.languages.title}
        </h2>
        <dl className="langs__list">
          {t.languages.items.map((item) => (
            <div key={item.name} className="langs__item">
              <dt>{item.name}</dt>
              <dd>{item.level}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="block block--cta">
        <Link href={id ? `/${lang}#contact` : `/${lang}/contact`} className="btn btn--solid">
          {t.cta}
          <Arrow size={16} className="flip-rtl" />
        </Link>
      </div>
    </div>
  );
}
