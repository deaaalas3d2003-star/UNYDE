import { notFound } from "next/navigation";
import { Arrow } from "@/components/arrow";
import { PageHead, PageShell } from "@/components/page-shell";
import { Reveal } from "@/components/reveal";
import { WorkGrid } from "@/components/work-grid";
import { socialById } from "@/config/site";
import { categories, projects, usedCategories } from "@/content/projects";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { buildMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]/work">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);
  return buildMetadata(lang, "/work", { title: t.meta.work, description: t.work.intro });
}

export default async function WorkPage({ params }: PageProps<"/[lang]/work">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const t = dict.work;
  const instagram = socialById("instagram");

  return (
    <PageShell>
      <div className="panel glass" data-fx>
        <PageHead eyebrow={t.eyebrow} title={t.title} intro={t.intro} index={2} />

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

        {projects.length > 0 ? (
          <WorkGrid projects={projects} used={usedCategories()} locale={lang} t={t} />
        ) : (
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
      </div>
    </PageShell>
  );
}
