import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Arrow } from "@/components/arrow";
import { PageLight } from "@/components/page-light";
import { Gallery } from "@/components/gallery";
import { ProjectFilm } from "@/components/project-film";
import { Scenes } from "@/components/scenes";
import { PageShell } from "@/components/page-shell";
import { Reveal } from "@/components/reveal";
import { Rise } from "@/components/rise";
import { ViewTransition } from "react";
import { blurOf } from "@/content/blur";
import { getNeighbours, getProject, projects } from "@/content/projects";
import { isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { buildMetadata } from "@/lib/metadata";
import { site, siteUrl } from "@/config/site";
import { SplitText } from "@/components/split-text";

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
    title: `${project.title[lang]} — ${lang === "ar" ? site.nameAr : site.name}`,
    description: project.summary[lang],
    image: false,
    type: "article",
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
      {!project.video && <PageLight key={`l${slug}`} tint={project.tint} from=".project__cover img" />}
      <script
        type="application/ld+json"
        // Static, trusted data from src/content/projects.ts.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CreativeWork",
            name: project.title[lang],
            description: project.summary[lang],
            image: `${siteUrl()}${project.cover.src}`,
            url: `${siteUrl()}${base}/work/${project.slug}`,
            inLanguage: lang,
            creator: { "@type": "Person", name: site.name, url: siteUrl() },
          }).replace(/</g, "\\u003c"),
        }}
      />
      <article
        className="panel glass"
        data-fx
        data-tint={project.tint.join(" ")}
        data-film={project.video ? "" : undefined}
        data-accent=""
        // The work's own colour runs through its page (globals.css, "The work's colour").
        style={{ "--ptint": project.tint.join(" ") } as React.CSSProperties}
      >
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
          <h1 className="phead__title" data-fit="">
            <SplitText text={project.title[lang]} by="letter" stagger={0.035} duration={1} delay={0.1} />
          </h1>
          <p className="phead__intro">{project.summary[lang]}</p>
        </header>

        {project.video ? (
          <ProjectFilm
            slug={project.slug}
            src={project.video.src}
            small={project.video.small}
            poster={project.cover.src}
            width={project.video.width}
            height={project.video.height}
            label={`${t.watch}: ${project.title[lang]}`}
            tint={project.tint}
          >
            <Scenes project={project} locale={lang} title={t.reel.scenes} />
            {project.brands && <p className="block__note">{t.brandNote}</p>}
          </ProjectFilm>
        ) : (
          <div className="project__cover">
            {/* The same name as the poster on the Work page: one morphs into the other. */}
            <ViewTransition name={`work-${project.slug}`} share="morph" default="none">
              <Image
                src={project.cover.src}
                alt={project.cover.alt[lang]}
                width={project.cover.width}
                height={project.cover.height}
                priority
                quality={80}
                sizes="(min-width: 1280px) 1040px, 100vw"
                placeholder={blurOf(project.cover.src) ? "blur" : "empty"}
                blurDataURL={blurOf(project.cover.src)}
              />
            </ViewTransition>
            {project.brands && <p className="block__note">{t.brandNote}</p>}
          </div>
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
          <nav className="nextwork" aria-label={t.title} style={{ "--tint": next.tint.join(" ") } as React.CSSProperties}>
            <Link href={`${base}/work/${prev.slug}`} className="nextwork__prev">
              <Arrow size={14} className="flip-ltr" />
              <span>
                {t.prev}: {prev.title[lang]}
              </span>
            </Link>
            <Link href={`${base}/work/${next.slug}`} className="nextwork__card" data-cursor={t.view}>
              <span className="nextwork__text">
                <span className="nextwork__label">{t.reel.next}</span>
                <Rise as="strong" text={next.title[lang]} className="nextwork__title" />
                <span className="nextwork__go" aria-hidden="true">
                  <Arrow size={20} className="flip-rtl" />
                </span>
              </span>
              {/* Named like the next work's own picture, so it grows into it. */}
              <ViewTransition name={`${next.video ? "film" : "work"}-${next.slug}`} share="morph" default="none">
                <span className="nextwork__media">
                  <Image
                    src={next.video ? next.video.thumb : next.cover.src}
                    alt=""
                    fill
                    quality={70}
                    sizes="(min-width: 860px) 240px, 40vw"
                    placeholder={blurOf(next.video ? next.video.thumb : next.cover.src) ? "blur" : "empty"}
                    blurDataURL={blurOf(next.video ? next.video.thumb : next.cover.src)}
                  />
                </span>
              </ViewTransition>
            </Link>
          </nav>
        )}
      </article>
    </PageShell>
  );
}
