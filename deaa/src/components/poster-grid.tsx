"use client";

import Image from "next/image";
import Link from "next/link";
import { ViewTransition, useEffect, useRef } from "react";
import { blurOf } from "@/content/blur";
import type { Project } from "@/content/projects";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { hscroll } from "@/lib/hscroll";
import { liveOf, refreshLight, scrollLight } from "@/lib/scroll-light";
import { imageColour } from "@/lib/ambient";

function tilt(e: React.PointerEvent<HTMLAnchorElement>) {
  if (e.pointerType !== "mouse") return;
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  el.style.setProperty("--kx", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
  el.style.setProperty("--ky", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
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
export function PosterGrid({ projects, locale, t }: { projects: Project[]; locale: Locale; t: Dictionary["work"] }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const light = scrollLight(
      [...el.querySelectorAll<HTMLElement>(".poster__frame")].map((f, i) => ({ el: f, tint: projects[i].tint, live: liveOf(f) })),
      { reach: 0.6, across: true },
    );
    // The prints slide in sideways, so the browser would wait until each is on
    // screen to start loading it (and show it blurred): start them all as the
    // row comes near.
    const warm = new IntersectionObserver(
      (es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        el.querySelectorAll<HTMLImageElement>(".poster__frame img").forEach((i) => (i.loading = "eager"));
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
    const row = hscroll(el, light.update);
    return () => {
      alive = false;
      warm.disconnect();
      row?.stop();
      light.stop();
    };
  }, [projects]);

  return (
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
                  <ViewTransition name={`work-${p.slug}`} share="morph" default="none">
                    <Image
                      src={p.cover.src}
                      alt={p.cover.alt[locale]}
                      width={p.cover.width}
                      height={p.cover.height}
                      quality={80}
                      sizes="(min-width: 1200px) 520px, (min-width: 560px) 45vw, 100vw"
                      placeholder={blurOf(p.cover.src) ? "blur" : "empty"}
                      blurDataURL={blurOf(p.cover.src)}
                    />
                  </ViewTransition>
                </span>
                <span className="poster__meta">
                  <span className="poster__title">{p.title[locale]}</span>
                  {p.year && <span className="poster__year latin">{p.year}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
