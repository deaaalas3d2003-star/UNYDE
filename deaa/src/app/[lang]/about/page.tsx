import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Arrow } from "@/components/arrow";
import { PageHead, PageShell } from "@/components/page-shell";
import { Marquee } from "@/components/marquee";
import { ImageReveal, Reveal } from "@/components/reveal";
import { Story } from "@/components/story";
import { site } from "@/config/site";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { buildMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);
  return buildMetadata(lang, "/about", { title: t.meta.about, description: t.meta.aboutDescription });
}

export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const t = dict.about;

  return (
    <PageShell>
      <div className="panel glass" data-fx>
        <div className="about">
          <div className="about__text">
            <PageHead eyebrow={t.eyebrow} title={t.title} index={3} />
            <Reveal>
              <p className="about__greeting">{t.greeting}</p>
              {t.paragraphs.map((p, i) => (
                <p key={i} className="about__p">
                  {p}
                </p>
              ))}
            </Reveal>
          </div>
          <ImageReveal className="about__media">
            <Image
              src={site.editorial.src}
              alt={dict.a11y.editorialAlt}
              fill
              priority
              quality={80}
              sizes="(min-width: 1024px) 420px, (min-width: 810px) 45vw, 100vw"
            />
          </ImageReveal>
        </div>

        <Marquee items={t.interests.flatMap((g) => g.items)} />

        <section className="block now" aria-labelledby="now-title">
          <h2 id="now-title" className="eyebrow">
            <span className="now__pulse" aria-hidden="true" />
            {t.now.title}
          </h2>
          <ul className="now__list">
            {t.now.items.map((item, i) => (
              <Reveal as="li" key={item.label} delay={i * 0.1} className="now__item">
                <span className="now__label">{item.label}</span>
                <p>{item.body}</p>
              </Reveal>
            ))}
          </ul>
        </section>

        <section className="block path" aria-labelledby="path-title">
          <h2 id="path-title" className="eyebrow">
            <span className="eyebrow__dot" aria-hidden="true" />
            {t.path.title}
          </h2>
          <Story />
          <div className="path__story">
            {t.path.items.map((item, k) => (
              <span key={item.title} className="path__stop" style={{ gridRow: k + 2 }} aria-hidden="true" />
            ))}
            <div className="path__stage">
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
              <div className="path__rail latin" aria-hidden="true">
                {t.path.items.map((item) => (
                  <span key={item.title} />
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="block" aria-labelledby="principles-title">
          <h2 id="principles-title" className="eyebrow">
            <span className="eyebrow__dot" aria-hidden="true" />
            {t.principlesTitle}
          </h2>
          <ol className="principles">
            {t.principles.map((p, i) => (
              <Reveal as="li" key={p.title} delay={i * 0.08}>
                <span className="principles__num latin" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </Reveal>
            ))}
          </ol>
        </section>

        <section className="block" aria-labelledby="interests-title">
          <h2 id="interests-title" className="eyebrow">
            <span className="eyebrow__dot" aria-hidden="true" />
            {t.interestsTitle}
          </h2>
          <div className="interests">
            {t.interests.map((g, i) => (
              <Reveal key={g.title} delay={i * 0.08} className="interests__group">
                <h3>{g.title}</h3>
                <ul>
                  {g.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </section>

        <div className="block block--cta">
          <Link href={`/${lang}/contact`} className="btn btn--solid">
            {t.cta}
            <Arrow size={16} className="flip-rtl" />
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
