"use client";

import Image from "next/image";
import Link from "next/link";
import { ViewTransition, useEffect, useRef } from "react";
import { Arrow } from "@/components/arrow";
import type { Project } from "@/content/projects";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { homeWorks } from "@/lib/home-works";

/**
 * A few of the figures, floating under the first screen of the home page,
 * each in its own light; the page takes the colour of the one in the
 * middle (or under the mouse), and each leads to its page. Which ones:
 * `homeWorks` in src/content/projects.ts.
 */
export function HomeWorks({ projects, locale, t }: { projects: Project[]; locale: Locale; t: Dictionary["home"]["works"] }) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const fx = homeWorks(el, projects.map((p) => p.tint));
    return () => fx.stop();
  }, [projects]);

  return (
    <section className="hworks" ref={root} aria-labelledby="hworks-title">
      <div className="hworks__head">
        <p className="eyebrow">
          <span className="eyebrow__dot" aria-hidden="true" />
          {t.tag}
        </p>
        <h2 id="hworks-title" className="hworks__title">
          {t.title}
        </h2>
      </div>
      <ul className="hworks__row">
        {projects.map((p, i) => {
          const c = p.cutout!;
          return (
            <li key={p.slug}>
              <Link
                href={`/${locale}/work/${p.slug}`}
                className="hwork"
                style={{ "--tint": p.tint.join(" "), "--i": i } as React.CSSProperties}
              >
                <span className="hwork__fig">
                  <ViewTransition name={`work-${p.slug}`} share="morph" default="none">
                    <Image src={c.src} alt="" width={c.width} height={c.height} quality={80} sizes="(min-width: 810px) 340px, 80vw" />
                  </ViewTransition>
                </span>
                <span className="hwork__name">{p.title[locale]}</span>
                {p.line && <span className="hwork__line">{p.line[locale]}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="hworks__foot">
        <Link href={`/${locale}/work`} className="btn btn--solid">
          {t.all}
          <Arrow size={16} className="flip-rtl" />
        </Link>
      </div>
    </section>
  );
}
