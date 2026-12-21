import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Arrow } from "@/components/arrow";
import { FilmBurnOnArrival, PageLight } from "@/components/film-burn";
import { Gallery } from "@/components/gallery";
import { ProjectFilm } from "@/components/project-film";
import { Scenes } from "@/components/scenes";
import { PageShell } from "@/components/page-shell";
import { ImageReveal, Reveal } from "@/components/reveal";
import { getNeighbours, getProject, projects } from "@/content/projects";
import { isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { buildMetadata } from "@/lib/metadata";

export const dynamicParams = false;

export function generateStaticParams() {
  // An empty list simply means no project pages exist yet.
  return locales.flatMap((lang) => projects.map((p) => ({ lang, slug: p.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/work/[slug]">) {
  const { lang, slug } = await params;
  const project = getProject(slug);
  if (!isLocale(lang) || !project) return {};
  return buildMetadata(lang, `/work/${slug}`, {
    title: `${project.title[lang]} — DEAA®`,
    description: project.summary[lang],
  });
}

export default async function ProjectPage({ params }: PageProps<"/[lang]/work/[slug]">) {
  const { lang, slug } = await params;
  const project = getProject(slug);
  if (!isLocale(lang) || !project) notFound();
  const dict = getDictionary(lang);
  const t = dict.work;
  const { prev, next } = getNeighbours(slug);
  const base = `/${lang}`;

  return (
    <PageShell>
      <FilmBurnOnArrival key={slug} tint={project.tint} />
      {!project.video && <PageLight key={`l${slug}`} tint={project.tint} />}
      <article className="panel glass" data-fx data-tint={project.tint.join(" ")} data-film={project.video ? "" : undefined}>
        <header className="project__head">
          <Link href={`${base}/work`} className="backlink">
            <Arrow size={14} className="flip-ltr" />
            {t.back}
          </Link>
          <p className="eyebrow">
            <span className="eyebrow__dot" aria-hidden="true" />
            {t.categories[project.category]}
            {project.conceptual && <span className="tag">{t.conceptual}</span>}
          </p>
          <h1 className="phead__title">{project.title[lang]}</h1>
          <p className="phead__intro">{project.summary[lang]}</p>
        </header>

        {project.video ? (
          <Reveal>
            <ProjectFilm
              src={project.video.src}
              poster={project.cover.src}
              width={project.video.width}
              height={project.video.height}
              label={`${t.watch}: ${project.title[lang]}`}
              tint={project.tint}
            >
              <Scenes project={project} locale={lang} title={t.cinema.scenes} />
              {project.brands && <p className="block__note">{t.brandNote}</p>}
            </ProjectFilm>
          </Reveal>
        ) : (
          <ImageReveal className="project__cover">
            <Image
              src={project.cover.src}
              alt={project.cover.alt[lang]}
              width={project.cover.width}
              height={project.cover.height}
              priority
              quality={80}
              sizes="(min-width: 1280px) 1040px, 100vw"
            />
          </ImageReveal>
        )}

        <section className="project__body" aria-label={t.details}>
          <Reveal>
            <dl className="facts">
              <div>
                <dt>{t.category}</dt>
                <dd>{t.categories[project.category]}</dd>
              </div>
              {project.year && (
                <div>
                  <dt>{t.year}</dt>
                  <dd className="latin">{project.year}</dd>
                </div>
              )}
              {project.tools && project.tools.length > 0 && (
                <div>
                  <dt>{t.tools}</dt>
                  <dd className="latin">{project.tools.join(", ")}</dd>
                </div>
              )}
              {project.details.map((d, i) => (
                <div key={i}>
                  <dt>{d.label[lang]}</dt>
                  <dd>{d.value[lang]}</dd>
                </div>
              ))}
              {project.credits?.map((c, i) => (
                <div key={`c${i}`}>
                  <dt>{c.role[lang]}</dt>
                  <dd className="latin">{c.name}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
          <div>
            {project.description && (
              <Reveal>
                <p className="project__lead">{project.description[lang]}</p>
              </Reveal>
            )}
            {project.creativeDirection && (
              <Reveal className="block block--flush">
                <h2 className="eyebrow">
                  <span className="eyebrow__dot" aria-hidden="true" />
                  {t.direction}
                </h2>
                <p className="project__text">{project.creativeDirection[lang]}</p>
              </Reveal>
            )}
            {project.process.length > 0 && (
              <div className="block block--flush">
                <h2 className="eyebrow">
                  <span className="eyebrow__dot" aria-hidden="true" />
                  {t.process}
                </h2>
                <ol className="steps">
                  {project.process.map((s, i) => (
                    <Reveal as="li" key={i} delay={i * 0.05}>
                      <h3>
                        <span className="latin steps__num">{String(i + 1).padStart(2, "0")}</span>
                        {s.title[lang]}
                      </h3>
                      <p>{s.body[lang]}</p>
                    </Reveal>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </section>

        {project.gallery.length > 0 && (
          <section className="block" aria-labelledby="gallery-title">
            <h2 id="gallery-title" className="eyebrow">
              <span className="eyebrow__dot" aria-hidden="true" />
              {t.gallery}
            </h2>
            <Gallery images={project.gallery} locale={lang} t={dict.gallery} a11y={dict.a11y} />
          </section>
        )}

        {prev && next && (
          <nav className="pager" aria-label={t.title}>
            <Link href={`${base}/work/${prev.slug}`}>
              <small>
                <Arrow size={14} className="flip-ltr" /> {t.prev}
              </small>
              <strong>{prev.title[lang]}</strong>
            </Link>
            <Link href={`${base}/work/${next.slug}`}>
              <small>
                {t.next} <Arrow size={14} className="flip-rtl" />
              </small>
              <strong>{next.title[lang]}</strong>
            </Link>
          </nav>
        )}
      </article>
    </PageShell>
  );
}
