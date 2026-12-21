"use client";

import { m } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { Category, Project } from "@/content/projects";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { ImageReveal } from "./reveal";

export function WorkGrid({
  projects,
  used,
  locale,
  t,
}: {
  projects: Project[];
  used: Category[];
  locale: Locale;
  t: Dictionary["work"];
}) {
  const [filter, setFilter] = useState<Category | "all">("all");
  const shown = filter === "all" ? projects : projects.filter((p) => p.category === filter);
  const options: (Category | "all")[] = used.length > 1 ? ["all", ...used] : [];

  return (
    <>
      {options.length > 0 && (
        <div className="filters" role="group" aria-label={t.category}>
          {options.map((c) => (
            <button
              key={c}
              type="button"
              className="filter"
              aria-pressed={filter === c}
              onClick={() => setFilter(c)}
            >
              {filter === c && (
                <m.span
                  className="filter__bg"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.35 }}
                />
              )}
              {c === "all" ? t.all : t.categories[c]}
            </button>
          ))}
        </div>
      )}
      <ul className="projects">
        {shown.map((p) => (
          <li key={p.slug}>
            <Link href={`/${locale}/work/${p.slug}`} className="project-card" style={{ display: "block" }} data-cursor={t.view}>
              <ImageReveal className="project-card__media">
                <Image
                  src={p.cover.src}
                  alt={p.cover.alt[locale]}
                  fill
                  quality={80}
                  sizes="(min-width: 760px) 50vw, 100vw"
                />
                <span className="project-card__view">{t.view}</span>
              </ImageReveal>
              <div className="project-card__meta">
                <div>
                  <h3 className="project-card__title">{p.title[locale]}</h3>
                  <p className="muted">{t.categories[p.category]}</p>
                </div>
                <div style={{ textAlign: "end" }}>
                  <span className="mono latin muted">{p.year}</span>
                  {p.conceptual && (
                    <div style={{ marginTop: 6 }}>
                      <span className="tag">{t.conceptual}</span>
                    </div>
                  )}
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
