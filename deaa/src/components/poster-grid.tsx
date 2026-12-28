"use client";

import Image from "next/image";
import Link from "next/link";
import { ViewTransition, useEffect, useRef } from "react";
import { blurOf } from "@/content/blur";
import type { Project } from "@/content/projects";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { hscroll } from "@/lib/hscroll";
import { posterView } from "@/lib/poster-view";
import { liveOf, refreshLight, scrollLight } from "@/lib/scroll-light";
import { imageColour } from "@/lib/ambient";

function tilt(e: React.PointerEvent<HTMLAnchorElement>) {
  if (e.pointerType !== "mouse") return;
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  el.style.setProperty(
    "--kx",
    (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3),
  );
  el.style.setProperty(
    "--ky",
    (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3),
  );
}

function untilt(e: React.PointerEvent<HTMLAnchorElement>) {
  e.currentTarget.style.setProperty("--kx", "0");
  e.currentTarget.style.setProperty("--ky", "0");
}

/**
 * The posters, as framed prints that lean towards the mouse and catch the
 * light. Scrolling down slides them past sideways (src/lib/hscroll.ts),
 * and the page takes the colour of the one in the middle.
 */
export function PosterGrid({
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
    const light = scrollLight(
      [...el.querySelectorAll<HTMLElement>(".poster__frame")].map((f, i) => ({
        el: f,
        tint: projects[i].tint,
        live: liveOf(f),
      })),
      { reach: 0.6, across: true },
    );
    // The prints slide in sideways, so the browser would wait until each is on
    // screen to start loading it (and show it blurred): start them all as the
    // row comes near.
    const warm = new IntersectionObserver(
      (es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        el.querySelectorAll<HTMLImageElement>(".poster__frame img").forEach(
          (i) => (i.loading = "eager"),
        );
        warm.disconnect();
      },
      { rootMargin: "150% 0px" },
    );
    warm.observe(el);
    // Each print lights the page in the colours of the print itself, once it has loaded.
    let alive = true;
    el.querySelectorAll<HTMLElement>(".poster__frame").forEach((f) => {
      const img = f.querySelector("img");
      if (img)
        imageColour(img).then((c) => {
          if (!alive || !c) return;
          f.dataset.live = c.map((n) => Math.round(n)).join(" ");
          refreshLight();
        });
    });
    // The sliding row, or (switched in poster-view.ts) a big grid that just scrolls.
    let row: ReturnType<typeof hscroll> = null;
    const view = posterView(el.closest("section") ?? el, {
      start() {
        row ??= hscroll(el, light.update);
        refreshLight();
      },
      stop() {
        row?.stop();
        row = null;
        refreshLight();
      },
    });
    return () => {
      alive = false;
      warm.disconnect();
      view.stop();
      row?.stop();
      light.stop();
    };
  }, [projects]);

  const v = t.postersView;
  return (
    <>
      <div className="pview" role="group" aria-label={v.label}>
        <button
          type="button"
          className="pview__btn"
          data-view="row"
          aria-pressed="true"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            aria-hidden="true"
          >
            <rect x="1.5" y="3.5" width="5" height="9" rx="1" />
            <rect x="9.5" y="3.5" width="5" height="9" rx="1" />
          </svg>
          {v.row}
        </button>
        <button
          type="button"
          className="pview__btn"
          data-view="grid"
          aria-pressed="false"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            aria-hidden="true"
          >
            <rect x="2.5" y="1.5" width="11" height="5.5" rx="1" />
            <rect x="2.5" y="9" width="11" height="5.5" rx="1" />
          </svg>
          {v.grid}
        </button>
      </div>
      <div className="hscroll" ref={root}>
        <div className="hscroll__pin">
          <ul className="posters hscroll__track">
            {projects.map((p) => (
              <li key={p.slug}>
                <Link
                  href={`/${locale}/work/${p.slug}`}
                  className="poster"
                  style={{ "--tint": p.tint.join(" ") } as React.CSSProperties}
                  data-cursor={t.view}
                  onPointerMove={tilt}
                  onPointerLeave={untilt}
                >
                  <span className="poster__frame">
                    <ViewTransition
                      name={`work-${p.slug}`}
                      share="morph"
                      default="none"
                    >
                      <Image
                        src={p.cover.src}
                        alt={p.cover.alt[locale]}
                        width={p.cover.width}
                        height={p.cover.height}
                        quality={80}
                        sizes="(min-width: 1200px) 520px, (min-width: 560px) 45vw, 100vw"
                        placeholder={blurOf(p.cover.src) ? "blur" : "empty"}
                        blurDataURL={blurOf(p.cover.src)}
                        style={{ "--ar": p.cover.width / p.cover.height } as React.CSSProperties}
                      />
                    </ViewTransition>
                  </span>
                  <span className="poster__meta">
                    <span className="poster__title">{p.title[locale]}</span>
                    {p.year && (
                      <span className="poster__year latin">{p.year}</span>
                    )}
                  </span>
                </Link>
                {/* Full screen, at the original resolution, with pinch zoom (src/lib/poster-view.ts). */}
                <button
                  type="button"
                  className="poster__zoom"
                  aria-label={`${v.zoom}: ${p.title[locale]}`}
                  data-zoom={p.cover.src}
                  data-alt={p.cover.alt[locale]}
                  data-title={p.title[locale]}
                  data-href={`/${locale}/work/${p.slug}`}
                  data-open={v.open}
                  data-hint={v.hint}
                  data-close={close}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    aria-hidden="true"
                  >
                    <circle cx="10.5" cy="10.5" r="6.5" />
                    <path d="m20 20-4.8-4.8M10.5 7.5v6M7.5 10.5h6" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
