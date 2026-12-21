"use client";

import Link from "next/link";
import { ViewTransition, useEffect, useRef } from "react";
import { Arrow } from "@/components/arrow";
import { Rise } from "@/components/rise";
import { blurOf } from "@/content/blur";
import Image from "next/image";
import { clock } from "@/components/scenes";
import type { Project } from "@/content/projects";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { cinema } from "@/lib/cinema";
import { reels } from "@/lib/reels";
import { scrollLight } from "@/lib/scroll-light";

/**
 * The 3D films as reels: one per screen, the one in the middle plays by
 * itself with its sound (src/lib/reels.ts), and the page's light blends
 * into each film's colour as it scrolls in (src/lib/scroll-light.ts).
 * Each film's picture morphs into the film on its own page.
 */
export function Reels({ projects, locale, t }: { projects: Project[]; locale: Locale; t: Dictionary["work"] }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const feed = reels(el, { play: t.reel.play, pause: t.reel.pause });
    const big = cinema(el);
    const light = scrollLight(
      [...el.querySelectorAll<HTMLElement>(".reel__screen")].map((m, i) => ({ el: m, tint: projects[i].tint })),
    );
    return () => {
      feed.stop();
      big.stop();
      light.stop();
    };
  }, [projects, t.reel.play, t.reel.pause]);

  const total = String(projects.length).padStart(2, "0");

  return (
    <div className="reels" ref={root} data-sound="on">
      <ol className="reels__list">
        {projects.map((p, i) => {
          const num = String(i + 1).padStart(2, "0");
          return (
            <li
              key={p.slug}
              className="reel"
              data-tint={p.tint.join(" ")}
              data-title={p.title[locale]}
              style={{ "--tint": p.tint.join(" ") } as React.CSSProperties}
            >
              <span className="reel__bignum latin" aria-hidden="true">
                {num}
              </span>
              <div className="reel__stage">
                <canvas className="reel__glow" aria-hidden="true" />
                <ViewTransition name={`film-${p.slug}`} share="morph" default="none">
                  <div className="reel__screen">
                    {/* eslint-disable-next-line @next/next/no-img-element -- the film's own first frame, already small */}
                    <img
                      className="reel__poster"
                      src={p.video!.thumb}
                      alt=""
                      width={540}
                      height={960}
                      loading={i === 0 ? "eager" : "lazy"}
                      decoding="async"
                      style={{ backgroundImage: blurOf(p.video!.thumb) && `url(${blurOf(p.video!.thumb)})` }}
                    />
                    <video
                      className="reel__video"
                      src={p.video!.src}
                      poster={p.video!.thumb}
                      playsInline
                      loop
                      muted
                      preload="none"
                      aria-hidden="true"
                      tabIndex={-1}
                    />
                    <span className="reel__shade" aria-hidden="true" />
                    <button
                      type="button"
                      className="reel__toggle"
                      data-cursor={t.reel.play}
                      aria-label={`${t.reel.play}: ${p.title[locale]}`}
                    >
                      <span className="reel__icon" aria-hidden="true">
                        <svg className="reel__icon-play" viewBox="0 0 24 24" width="26" height="26">
                          <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
                        </svg>
                        <svg className="reel__icon-pause" viewBox="0 0 24 24" width="26" height="26">
                          <path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z" fill="currentColor" />
                        </svg>
                      </span>
                    </button>
                    <span className="reel__hint" aria-hidden="true">
                      {t.reel.tap}
                    </span>
                    <button type="button" className="reel__sound" aria-pressed="true" aria-label={t.reel.sound}>
                      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
                        <path
                          className="reel__waves"
                          d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                        />
                        <path
                          className="reel__cross"
                          d="M16 9.5l5 5M21 9.5l-5 5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                        />
                      </svg>
                    </button>
                    <button type="button" className="reel__expand" aria-label={`${t.reel.cinema}: ${p.title[locale]}`} data-cursor={t.reel.cinema}>
                      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                        <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                    <span className="reel__bar" aria-hidden="true">
                      <span />
                    </span>
                  </div>
                </ViewTransition>
              </div>
              <div className="reel__info">
                <p className="reel__num latin" aria-hidden="true">
                  {num} / {total}
                </p>
                <Rise as="h3" text={p.title[locale]} className="reel__title" manual />
                <p className="reel__summary">{p.summary[locale]}</p>
                <Link href={`/${locale}/work/${p.slug}`} className="reel__link" data-magnet>
                  {t.reel.page}
                  <Arrow size={14} className="flip-rtl" />
                </Link>
              </div>
            </li>
          );
        })}
      </ol>
      <dialog className="cinema" aria-label={t.reel.cinema}>
        <div className="cinema__stage" />
        <div className="cinema__bar">
          <p className="cinema__title" />
          <label className="cinema__track">
            <span className="sr-only">{t.reel.seek}</span>
            <input className="cinema__seek" type="range" min={0} max={1} step={0.1} defaultValue={0} />
          </label>
          <span className="cinema__time latin" aria-hidden="true">0:00</span>
          {projects.map((p, i) => (
            <div key={p.slug} className="cinema__scenes" data-for={i} hidden>
              <span className="cinema__label">{t.reel.scenes}</span>
              <ol>
                {(p.video?.scenes ?? []).map((at, k) => (
                  <li key={at}>
                    <button type="button" data-at={at} aria-label={`${t.reel.scenes} ${k + 1}, ${clock(at)}`}>
                      {p.gallery[k] && <Image src={p.gallery[k].src} alt="" width={64} height={114} quality={60} sizes="48px" />}
                      <span className="latin">{clock(at)}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          ))}
          <button type="button" className="cinema__close" aria-label={t.reel.close}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </dialog>
    </div>
  );
}
