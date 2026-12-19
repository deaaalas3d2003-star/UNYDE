import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Arrow } from "@/components/arrow";
import { Dock } from "@/components/dock";
import { Gallery } from "@/components/gallery";
import { Nav } from "@/components/nav";
import { ImageReveal, Reveal } from "@/components/reveal";
import { Footer } from "@/components/sections/footer";
import { getNeighbours, getProject, projects } from "@/content/projects";
import { isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { buildMetadata } from "@/lib/metadata";

export const dynamicParams = false;

export function generateStaticParams() {
  // Next requires at least one param set per static segment; an empty list
  // simply means no project pages exist yet.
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
  const other = lang === "en" ? "ar" : "en";
  const base = `/${lang}`;

  return (
    <>
      <Nav locale={lang} dict={dict} base={base} alternateHref={`/${other}/work/${slug}`} />
      <main id="main">
        <article>
          <header className="container project-hero">
            <Reveal>
              <Link href={`${base}#work`} className="label">
                {t.back}
              </Link>
              <h1 className="display" style={{ marginTop: 28 }}>
                {project.title[lang]}
              </h1>
              <p className="lead muted" style={{ marginTop: 24, maxWidth: "28ch" }}>
                {project.summary[lang]}
              </p>
              {project.conceptual && (
                <p style={{ marginTop: 20 }}>
                  <span className="tag">{t.conceptual}</span>
                </p>
              )}
            </Reveal>
            <ImageReveal className="project-hero__cover">
              <Image
                src={project.cover.src}
                alt={project.cover.alt[lang]}
                width={project.cover.width}
                height={project.cover.height}
                priority
                quality={80}
                sizes="100vw"
              />
            </ImageReveal>
          </header>

          <section className="container section project-body" aria-label={t.details}>
            <Reveal>
              <h2 className="label" style={{ marginBottom: 20 }}>
                {t.details}
              </h2>
              <dl className="facts">
                <div>
                  <dt>{t.category}</dt>
                  <dd>{t.categories[project.category]}</dd>
                </div>
                <div>
                  <dt>{t.year}</dt>
                  <dd className="mono latin">{project.year}</dd>
                </div>
                {project.details.map((d, i) => (
                  <div key={i}>
                    <dt>{d.label[lang]}</dt>
                    <dd>{d.value[lang]}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
            <div>
              <Reveal>
                <p className="lead">{project.description[lang]}</p>
              </Reveal>
              {project.process.length > 0 && (
                <div style={{ marginTop: 64 }}>
                  <h2 className="label" style={{ marginBottom: 20 }}>
                    {t.process}
                  </h2>
                  <ol className="steps">
                    {project.process.map((s, i) => (
                      <Reveal as="li" key={i} delay={i * 0.05}>
                        <h3>
                          <span className="mono latin muted">0{i + 1} </span>
                          {s.title[lang]}
                        </h3>
                        <p className="muted">{s.body[lang]}</p>
                      </Reveal>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          </section>

          {project.gallery.length > 0 && (
            <section className="container section section--tight" aria-label={t.gallery}>
              <h2 className="label" style={{ marginBottom: 32 }}>
                {t.gallery}
              </h2>
              <Gallery images={project.gallery} locale={lang} t={dict.gallery} a11y={dict.a11y} />
            </section>
          )}

          {prev && next && (
            <nav className="container" aria-label={t.label}>
              <div className="pager">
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
              </div>
            </nav>
          )}
        </article>
      </main>
      <Footer dict={dict} base={base} />
      <Dock dict={dict} base={base} />
    </>
  );
}
