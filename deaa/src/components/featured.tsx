import Image from "next/image";
import Link from "next/link";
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
      style={{ "--tint": p.tint.join(" ") } as React.CSSProperties}
    >
      <Link href={`/${locale}/work/${p.slug}`} className="featured__link" data-cursor={t.view}>
        <span className="featured__media">
          {/* On phones the square picture is cropped to the screen's height, so it is drawn about that wide. */}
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
        </span>
        <span className="featured__text">
          <span className="eyebrow featured__eyebrow">
            <span className="eyebrow__dot" aria-hidden="true" />
            {t.featured.tag}
          </span>
          <span id="featured-title" className="featured__title">
            {p.title[locale]}
          </span>
          <span className="featured__summary">{p.summary[locale]}</span>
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
