import Link from "next/link";
import { preload } from "react-dom";
import { Arrow } from "@/components/arrow";
import { PageHead } from "@/components/page-shell";
import { Reveal } from "@/components/reveal";
import { Featured } from "@/components/featured";
import { PosterGrid } from "@/components/poster-grid";
import { Reels } from "@/components/reels";
import { Stages } from "@/components/stages";
import { socialById } from "@/config/site";
import { categories, featured, projects } from "@/content/projects";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n";

/**
 * The work section: its own page at /work, and one stretch of the
 * one-page home (with an id the bar links to, and an h2 title there).
 * On the home page it is a glimpse (the featured work and the films) and
 * leads to the Work page, which keeps everything: the scenes, the prints
 * and the disciplines.
 */
export function WorkSection({ lang, id }: { lang: Locale; id?: string }) {
  const level = id ? "h2" : "h1";
  const glimpse = !!id;
  const dict = getDictionary(lang);
  const t = dict.work;
  const instagram = socialById("instagram");
  const films = projects.filter((p) => p.video);
  const stills = projects.filter((p) => !p.video);
  // Works whose figure stands alone get a scene each; the rest stay prints in the row.
  const staged = stills.filter((p) => p.cutout && p.slug !== featured);
  const prints = stills.filter((p) => !p.cutout && p.slug !== featured);
  const top = projects.find((p) => p.slug === featured);
  // Without a featured work, the first film's frame is usually the largest thing on screen: fetch it early.
  if (!top && films[0]?.video) preload(films[0].video.thumb, { as: "image", fetchPriority: "high" });

  return (
    <div className="panel glass" data-fx id={id} data-section={id ? "" : undefined}>
      <PageHead level={level} title={t.title} intro={t.intro} />

      {top && <Featured project={top} locale={lang} t={t} />}

      <Reveal className="progress">
        <div className="progress__head">
          <span className="progress__tag">
            <span className="progress__dot" aria-hidden="true" />
            {t.progress.tag}
          </span>
          <span className="progress__num latin" aria-hidden="true">
            01
          </span>
        </div>
        <h2 className="progress__title">{t.progress.title}</h2>
        <p className="progress__body">{t.progress.body}</p>
        <span className="progress__bar" aria-hidden="true">
          <span />
        </span>
      </Reveal>

      {films.length > 0 && (
        <section className="block" aria-labelledby="reel-title">
          <div className="block__head">
            <h2 id="reel-title" className="eyebrow">
              <span className="eyebrow__dot" aria-hidden="true" />
              {t.reelTitle}
            </h2>
            <p className="block__intro">{t.reelIntro}</p>
          </div>
          <Reels projects={films} locale={lang} t={t} />
          {/* The note is said once, after the prints (here only when there are none). */}
          {stills.length === 0 && <p className="block__note">{t.brandNote}</p>}
        </section>
      )}

      {/* On the home page the designs themselves, whole (never cropped), slide
          past sideways as the page scrolls, and the page takes the colour of
          the one in the middle. */}
      {glimpse && stills.length > 0 && (
        <section className="block" aria-labelledby="posters-title">
          <div className="block__head">
            <h2 id="posters-title" className="eyebrow">
              <span className="eyebrow__dot" aria-hidden="true" />
              {t.postersTitle}
            </h2>
          </div>
          <PosterGrid projects={stills.filter((p) => p.slug !== featured)} locale={lang} t={t} close={dict.a11y.close} />
          <p className="block__note">{t.brandNote}</p>
        </section>
      )}

      {glimpse && (
        <Reveal className="workmore">
          <Link href={`/${lang}/work`} className="btn btn--solid">
            {t.allWork}
            <Arrow size={16} className="flip-rtl" />
          </Link>
        </Reveal>
      )}

      {!glimpse && stills.length > 0 && (
        <section className="block" aria-labelledby="posters-title">
          <div className="block__head">
            <h2 id="posters-title" className="eyebrow">
              <span className="eyebrow__dot" aria-hidden="true" />
              {t.postersTitle}
            </h2>
            <p className="block__intro">{t.postersIntro}</p>
          </div>
          {staged.length > 0 && <Stages projects={staged} locale={lang} t={t} close={dict.a11y.close} />}
          {prints.length > 0 && <PosterGrid projects={prints} locale={lang} t={t} close={dict.a11y.close} />}
          {/* Once, for every work on the page that shows a brand (the films, the featured car, the prints). */}
          <p className="block__note">{t.brandNote}</p>
        </section>
      )}

      {projects.length > 0 ? null : (
        <Reveal className="empty">
          <span className="empty__mark latin" aria-hidden="true">
            00
          </span>
          <div>
            <h2 className="empty__title">{t.emptyTitle}</h2>
            <p className="empty__body">{t.emptyBody}</p>
            {instagram && (
              <a href={instagram.url} target="_blank" rel="noopener noreferrer" className="btn">
                {t.emptyCta}
                <Arrow diagonal size={16} className="flip-rtl" />
                <span className="sr-only">({dict.a11y.opensNewTab})</span>
              </a>
            )}
          </div>
        </Reveal>
      )}

      {!glimpse && (
        <section className="disciplines" aria-labelledby="disciplines-title">
          <h2 id="disciplines-title" className="eyebrow">
            <span className="eyebrow__dot" aria-hidden="true" />
            {t.disciplines}
          </h2>
          <ol className="disciplines__list">
            {categories.map((c, i) => (
              <li key={c}>
                <span className="latin disciplines__num" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {t.categories[c]}
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
