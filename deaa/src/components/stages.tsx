"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Arrow } from "@/components/arrow";
import type { Project } from "@/content/projects";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { refreshLight, scrollLight } from "@/lib/scroll-light";

/**
 * The works whose figure stands on its own (a cutout), each given a whole
 * scene of the Work page: the light falls on it from above in its colour,
 * its name sits large behind it, and short labels point at what is in it.
 * As each comes to the middle the page takes its colour (scroll-light.ts).
 * The zoom button opens the whole original piece (poster-view.ts, wired by
 * the poster row in the same section).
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
    const scenes = [...el.querySelectorAll<HTMLElement>(".stage")];
    const light = scrollLight(
      scenes.map((s, i) => ({ el: s.querySelector<HTMLElement>(".stage__fig") ?? s, tint: projects[i].tint })),
      { reach: 0.55 },
    );
    // Each scene comes up once, as it comes into view.
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.setAttribute("data-in", "");
          io.unobserve(e.target);
        }),
      { rootMargin: "0px 0px -18% 0px" },
    );
    scenes.forEach((s) => io.observe(s));
    // Keep every label on screen: one that would run past the edge goes to the
    // other side of its dot, and if it still does not fit, slides back in.
    const fit = () => {
      const edge = 8;
      const vw = document.documentElement.clientWidth;
      el.querySelectorAll<HTMLElement>(".stage__mark").forEach((m) => {
        m.dataset.side = m.dataset.home ??= m.dataset.side;
        m.style.removeProperty("--nudge");
        const out = (r: DOMRect) => Math.max(0, edge - r.left) || -Math.max(0, r.right - (vw - edge));
        let r = m.getBoundingClientRect();
        if (out(r)) {
          m.dataset.side = m.dataset.side === "left" ? "right" : "left";
          const r2 = m.getBoundingClientRect();
          if (Math.abs(out(r2)) > Math.abs(out(r))) m.dataset.side = m.dataset.home;
          r = m.getBoundingClientRect();
          const d = out(r);
          if (d) m.style.setProperty("--nudge", `${d}px`);
        }
      });
    };
    fit();
    addEventListener("resize", fit);
    document.fonts?.ready.then(fit);
    refreshLight();
    return () => {
      removeEventListener("resize", fit);
      io.disconnect();
      light.stop();
    };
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
            <span className="stage__word" aria-hidden="true">
              {p.title[locale]}
            </span>
            <div className="stage__fig">
              {/* The same link as the title, kept out of the tab order. */}
              <Link href={href} className="stage__link" tabIndex={-1} aria-label={p.title[locale]}>
                <Image
                  src={c.src}
                  alt=""
                  width={c.width}
                  height={c.height}
                  quality={82}
                  sizes="(min-width: 900px) 620px, 100vw"
                />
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
              <p className="stage__summary">{p.summary[locale]}</p>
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
