import { socialById } from "@/config/site";
import { categories, projects, usedCategories } from "@/content/projects";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { Arrow } from "../arrow";
import { Reveal } from "../reveal";
import { SectionHead } from "../section-head";
import { WorkGrid } from "../work-grid";

export function Work({ dict, locale }: { dict: Dictionary; locale: Locale }) {
  const t = dict.work;
  const instagram = socialById("instagram");
  const hasProjects = projects.length > 0;

  return (
    <section id="work" className="section" aria-labelledby="work-title">
      <div className="container">
        <SectionHead label={t.label} index="(03)" />
        <Reveal>
          <div className="pill-label">
            <span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="m12 3 9 5-9 5-9-5 9-5Z" />
                <path d="m3 13 9 5 9-5" />
              </svg>
              {t.label}
            </span>
          </div>
          <h2 id="work-title" className="display work__title">
            {t.title}
          </h2>
        </Reveal>

        {hasProjects ? (
          <WorkGrid projects={projects} used={usedCategories()} locale={locale} t={t} />
        ) : (
          instagram && (
            <Reveal className="empty">
              <h3>{t.emptyTitle}</h3>
              <p>{t.emptyBody}</p>
              <a href={instagram.url} target="_blank" rel="noopener noreferrer" className="btn btn--primary">
                {t.emptyCta}
                <Arrow className="btn__arrow" diagonal />
                <span className="sr-only">({dict.a11y.opensNewTab})</span>
              </a>
            </Reveal>
          )
        )}

        <div className="disciplines">
          <div className="disciplines__head">
            <span>{t.disciplines}</span>
            <span className="mono latin">({String(categories.length).padStart(2, "0")})</span>
          </div>
          <ul>
            {categories.map((c, i) => (
              <Reveal as="li" key={c} delay={(i % 2) * 0.05}>
                <span className="mono latin">{String(i + 1).padStart(2, "0")}</span>
                {t.categories[c]}
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
