import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import { Arrow } from "@/components/arrow";
import { blurOf } from "@/content/blur";
import type { Project } from "@/content/projects";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";

/**
 * One work, given the whole first screen of the Work page before the rest:
 * the picture as large as it goes, its name over it and a way in. Which
 * work it is: `featured` in src/content/projects.ts.
 */
export function Featured({
  project: p,
  locale,
  t,
}: {
  project: Project;
  locale: Locale;
  t: Dictionary["work"];
}) {
  return (
    <section
      className="featured"
      aria-labelledby="featured-title"
      style={{ "--tint": p.tint.join(" "), "--arh": p.cover.height / p.cover.width } as React.CSSProperties}
    >
      <Link href={`/${locale}/work/${p.slug}`} className="featured__link" data-cursor={t.view}>
        <span className="featured__media">
          {/* On phones the square picture is cropped to the screen's height, so it is drawn about that wide. */}
          <ViewTransition name={`work-${p.slug}`} share="morph" default="none">
          <Image
            src={p.cover.src}
            alt={p.cover.alt[locale]}
            width={p.cover.width}
            height={p.cover.height}
            quality={80}
            sizes="(min-width: 810px) 560px, 84vh"
            preload
            fetchPriority="high"
            placeholder={blurOf(p.cover.src) ? "blur" : "empty"}
            blurDataURL={blurOf(p.cover.src)}
          />
          </ViewTransition>
          {p.glints && <Glints project={p} />}
        </span>
        <span className="featured__text">
          <span className="eyebrow featured__eyebrow">
            <span className="eyebrow__dot" aria-hidden="true" />
            {t.featured.tag}
          </span>
          <span id="featured-title" className="featured__title">
            {p.title[locale]}
          </span>
          <span className="featured__summary">{(p.line ?? p.summary)[locale]}</span>
          <span className="btn btn--solid featured__cta">
            {t.featured.cta}
            <Arrow size={16} className="flip-rtl" />
          </span>
        </span>
      </Link>
      {p.brands && <p className="block__note">{t.brandNote}</p>}
    </section>
  );
}

/**
 * Light playing on the picture: its lamps breathe and a sheen runs across
 * its shape now and then. Drawn in the picture's own pixels and cropped the
 * way the picture is (slice = object-fit: cover), so it stays on it.
 */
function Glints({ project: p }: { project: Project }) {
  const g = p.glints!;
  const { width: w, height: h } = p.cover;
  const id = `glint-${p.slug}`;
  return (
    <svg className="glints" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-lamp`}>
          <stop offset="0" stopColor="#fffbe8" stopOpacity="1" />
          <stop offset="0.25" stopColor="#fff2c8" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff2c8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-sheen`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${id}-mask`} maskUnits="userSpaceOnUse" x="0" y="0" width={w} height={h}>
          <image href={g.mask} x="0" y="0" width={w} height={h} preserveAspectRatio="none" />
        </mask>
      </defs>
      <g mask={`url(#${id}-mask)`}>
        <rect className="glints__sheen" x={-w * 0.5} y="0" width={w * 0.5} height={h} fill={`url(#${id}-sheen)`} />
      </g>
      {g.lights.map((l, i) => (
        <circle key={i} className="glints__lamp" cx={l.x} cy={l.y} r={l.r} fill={`url(#${id}-lamp)`} style={{ animationDelay: `${i * 0.25}s` }} />
      ))}
    </svg>
  );
}
