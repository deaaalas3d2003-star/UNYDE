"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { Project } from "@/content/projects";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";

/**
 * A row of vertical 3D films. Each card plays its short silent loop only
 * while it is on screen (and never with reduced motion, where the still
 * frame stays). On phones the row scrolls sideways with snapping.
 */
export function Showreel({ projects, locale, t }: { projects: Project[]; locale: Locale; t: Dictionary["work"] }) {
  const root = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const list = root.current;
    if (!list) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const videos = [...list.querySelectorAll<HTMLVideoElement>("video")];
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
    videos.forEach((v) => io.observe(v));
    return () => io.disconnect();
  }, []);

  return (
    <ul className="films" ref={root}>
      {projects.map((p, i) => (
        <li key={p.slug} className="films__item" style={{ "--i": i } as React.CSSProperties}>
          <Link href={`/${locale}/work/${p.slug}`} className="films__card" data-cursor={t.view}>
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
            </span>
            <span className="films__meta">
              <span className="films__num latin" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="films__title">{p.title[locale]}</span>
              <span className="films__tag">{t.film}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
