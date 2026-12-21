"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Arrow } from "@/components/arrow";
import { Scenes } from "@/components/scenes";
import type { Project } from "@/content/projects";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { openCinema, wireCinema } from "@/lib/cinema";
import { scrollLight } from "@/lib/scroll-light";

/**
 * The 3D films, one after another down the page. Each plays its short
 * silent loop only while it is on screen (never with reduced motion), the
 * page's light blends into each film's colour as it scrolls into the
 * middle, and pressing a film opens it in cinema mode.
 */
export function Showreel({ projects, locale, t }: { projects: Project[]; locale: Locale; t: Dictionary["work"] }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const dialogs = [...el.querySelectorAll<HTMLDialogElement>("dialog.cinema")];
    dialogs.forEach(wireCinema);
    const light = scrollLight(
      [...el.querySelectorAll<HTMLElement>(".films__media")].map((m, i) => ({ el: m, tint: projects[i].tint })),
    );
    // Back to the scroll colour once a film closes.
    dialogs.forEach((d) => d.addEventListener("close", light.update));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return light.stop;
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
      light.stop();
    };
  }, [projects]);

  const open = (slug: string, card: HTMLElement) => {
    const dialog = root.current?.querySelector<HTMLDialogElement>(`#cinema-${slug}`);
    if (dialog) openCinema(dialog, card.querySelector<HTMLElement>(".films__media"));
  };

  return (
    <div className="showreel" ref={root}>
      <ol className="films">
        {projects.map((p, i) => (
          <li key={p.slug} className="films__item" style={{ "--tint": p.tint.join(" ") } as React.CSSProperties}>
            <button
              type="button"
              className="films__card"
              data-cursor={t.cinema.play}
              aria-haspopup="dialog"
              onClick={(e) => open(p.slug, e.currentTarget)}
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
              <span className="sr-only">
                {t.watch}: {p.title[locale]}
              </span>
            </button>
            <div className="films__text">
              <span className="films__num latin" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="films__title">{p.title[locale]}</h3>
              <p className="films__summary">{p.summary[locale]}</p>
              <span className="films__tag">{t.film}</span>
            </div>
          </li>
        ))}
      </ol>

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
