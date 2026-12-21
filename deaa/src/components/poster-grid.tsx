"use client";

import Image from "next/image";
import Link from "next/link";
import type { Project } from "@/content/projects";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";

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

/** The posters, as framed prints that lean towards the mouse and catch the light. */
export function PosterGrid({ projects, locale, t }: { projects: Project[]; locale: Locale; t: Dictionary["work"] }) {
  return (
    <ul className="posters">
      {projects.map((p) => (
        <li key={p.slug}>
          <Link
            href={`/${locale}/work/${p.slug}`}
            className="poster"
            data-cursor={t.view}
            onPointerMove={tilt}
            onPointerLeave={untilt}
          >
            <span className="poster__frame">
              <Image
                src={p.cover.src}
                alt={p.cover.alt[locale]}
                width={p.cover.width}
                height={p.cover.height}
                quality={80}
                sizes="(min-width: 1200px) 520px, (min-width: 560px) 45vw, 100vw"
              />
            </span>
            <span className="poster__meta">
              <span className="poster__title">{p.title[locale]}</span>
              {p.year && <span className="poster__year latin">{p.year}</span>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
