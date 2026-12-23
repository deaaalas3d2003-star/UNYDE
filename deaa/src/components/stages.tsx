"use client";

import Image from "next/image";
import Link from "next/link";
import { ViewTransition, useEffect, useRef } from "react";
import { Arrow } from "@/components/arrow";
import type { Project } from "@/content/projects";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { stages } from "@/lib/stages";

/**
 * The works whose figure stands on its own (a cutout), each given a whole
 * scene of the Work page: the light falls on it from above in its colour,
 * its name sits large behind it, and short labels point at what is in it.
 * As each comes to the middle the page takes its colour (src/lib/stages.ts).
 * The zoom button opens the whole original piece (poster-view.ts).
 */
export function Stages({
  projects,
  locale,
  t,
  close,
}: {
  projects: Project[];
  locale: Locale;
  t: Dictionary["work"];
  close: string;
}) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const fx = stages(el, projects.map((p) => p.tint));
    return () => fx.stop();
  }, [projects]);

  const v = t.postersView;
  const n = projects.length;
  return (
    <div className="stages" ref={root}>
      {projects.map((p, i) => {
        const c = p.cutout!;
        const href = `/${locale}/work/${p.slug}`;
        return (
          <article
            key={p.slug}
            className="stage"
            style={{ "--tint": p.tint.join(" ") } as React.CSSProperties}
            aria-labelledby={`stage-${p.slug}`}
          >
            {/* The name large behind the figure: only a name in Chinese characters, as a mark. */}
            {/\p{Script=Han}/u.test(p.title.en) && (
              <span className="stage__word" aria-hidden="true">
                {p.title[locale]}
              </span>
            )}
            <div className="stage__fig">
              {/* The same link as the title, kept out of the tab order. */}
              <Link href={href} className="stage__link" tabIndex={-1} aria-label={p.title[locale]}>
                {/* Into the work's page, the figure becomes its picture there (the same name). */}
                <ViewTransition name={`work-${p.slug}`} share="morph" default="none">
                  <Image
                    src={c.src}
                    alt=""
                    width={c.width}
                    height={c.height}
                    quality={82}
                    sizes="(min-width: 900px) 620px, 100vw"
                  />
                </ViewTransition>
              </Link>
              {c.marks?.map((m, k) => (
                <span
                  key={k}
                  className="stage__mark"
                  data-side={m.x < 0.5 ? "left" : "right"}
                  style={
                    {
                      left: `${m.x * 100}%`,
                      top: `${m.y * 100}%`,
                      "--k": k,
                    } as React.CSSProperties
                  }
                >
                  <i aria-hidden="true" />
                  <span>{m.label[locale]}</span>
                </span>
              ))}
            </div>
            <div className="stage__info">
              <span className="stage__num latin" aria-hidden="true">
                {String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
              </span>
              <h3 id={`stage-${p.slug}`} className="stage__title">
                <Link href={href} data-cursor={t.view}>
                  {p.title[locale]}
                </Link>
              </h3>
              <p className="stage__summary">{(p.line ?? p.summary)[locale]}</p>
              <div className="stage__actions">
                <Link href={href} className="btn btn--solid">
                  {t.featured.cta}
                  <Arrow size={16} className="flip-rtl" />
                </Link>
                <button
                  type="button"
                  className="btn stage__zoom"
                  data-zoom={p.cover.src}
                  data-alt={p.cover.alt[locale]}
                  data-title={p.title[locale]}
                  data-href={href}
                  data-open={v.open}
                  data-hint={v.hint}
                  data-close={close}
                >
                  {v.whole}
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
