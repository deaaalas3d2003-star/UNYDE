"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Arrow } from "@/components/arrow";
import { Scenes } from "@/components/scenes";
import type { Project } from "@/content/projects";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { pageLight } from "@/lib/ambient";
import { openCinema, wireCinema } from "@/lib/cinema";

/**
 * A row of vertical 3D films. Each card plays its short silent loop only
 * while it is on screen (never with reduced motion), lights the page in
 * the film's colour under the mouse, and opens the full film in cinema
 * mode. On phones the row scrolls sideways with snapping.
 */
export function Showreel({ projects, locale, t }: { projects: Project[]; locale: Locale; t: Dictionary["work"] }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    el.querySelectorAll<HTMLDialogElement>("dialog.cinema").forEach(wireCinema);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const v = e.target as HTMLVideoElement;
          if (e.isIntersecting) v.play().catch(() => {});
          else v.pause();
        }
      },
      { threshold: 0.4 },
    );
    el.querySelectorAll<HTMLVideoElement>(".films video").forEach((v) => io.observe(v));
    return () => {
      io.disconnect();
      pageLight(null);
    };
  }, []);

  const open = (slug: string, card: HTMLElement) => {
    const dialog = root.current?.querySelector<HTMLDialogElement>(`#cinema-${slug}`);
    if (dialog) openCinema(dialog, card.querySelector<HTMLElement>(".films__media"));
  };
  const light = (p: Project | null) => {
    if (!document.documentElement.hasAttribute("data-cinema")) pageLight(p ? p.tint : null);
  };

  return (
    <div className="showreel" ref={root}>
      <ul className="films">
        {projects.map((p, i) => (
          <li key={p.slug} className="films__item" style={{ "--i": i, "--tint": p.tint.join(" ") } as React.CSSProperties}>
            <button
              type="button"
              className="films__card"
              data-cursor={t.cinema.play}
              aria-haspopup="dialog"
              onClick={(e) => open(p.slug, e.currentTarget)}
              onPointerEnter={(e) => e.pointerType === "mouse" && light(p)}
              onPointerLeave={() => light(null)}
            >
              <span className="films__media">
                <video
                  src={p.video!.loop}
                  poster={p.video!.thumb}
                  muted
                  loop
                  playsInline
                  preload="none"
                  aria-hidden="true"
                  tabIndex={-1}
                />
                <span className="films__play" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="18" height="18">
                    <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
                  </svg>
                </span>
              </span>
              <span className="films__meta">
                <span className="films__num latin" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="films__title">{p.title[locale]}</span>
                <span className="films__tag">{t.film}</span>
              </span>
              <span className="sr-only">{t.watch}</span>
            </button>
          </li>
        ))}
      </ul>

      {projects.map((p, i) => (
        <dialog
          key={p.slug}
          id={`cinema-${p.slug}`}
          className="cinema"
          aria-labelledby={`cinema-${p.slug}-title`}
          data-tint={p.tint.join(" ")}
          style={{ "--tint": p.tint.join(" ") } as React.CSSProperties}
        >
          <div className="cinema__inner">
            <div className="cinema__stage">
              <canvas className="cinema__glow" aria-hidden="true" />
              <video
                className="cinema__video"
                src={p.video!.src}
                poster={p.cover.src}
                width={p.video!.width}
                height={p.video!.height}
                controls
                playsInline
                preload="none"
                aria-label={`${t.watch}: ${p.title[locale]}`}
              />
            </div>
            <div className="cinema__side">
              <p className="cinema__num latin">
                {String(i + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}
              </p>
              <h2 id={`cinema-${p.slug}-title`} className="cinema__title">
                {p.title[locale]}
              </h2>
              <p className="cinema__summary">{p.summary[locale]}</p>
              <Scenes project={p} locale={locale} title={t.cinema.scenes} />
              <Link href={`/${locale}/work/${p.slug}`} className="cinema__page">
                {t.cinema.page}
                <Arrow size={14} className="flip-rtl" />
              </Link>
              {p.brands && <p className="cinema__note">{t.brandNote}</p>}
            </div>
          </div>
          <button type="button" className="cinema__close" data-cinema-close aria-label={t.cinema.close}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </dialog>
      ))}
    </div>
  );
}
