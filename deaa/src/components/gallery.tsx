"use client";

import { AnimatePresence, m } from "motion/react";
import { DUR } from "@/lib/motion";
import Image from "next/image";
import { blurOf } from "@/content/blur";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Bilingual, ProjectImage } from "@/content/projects";
import type { Locale } from "@/i18n/config";
import { fill, type Dictionary } from "@/i18n";
import { Arrow } from "./arrow";

export type GalleryImage = ProjectImage & { caption?: Bilingual };

/** Masonry grid with a keyboard- and swipe-friendly full-screen lightbox. */
export function Gallery({
  images,
  locale,
  t,
  a11y,
}: {
  images: GalleryImage[];
  locale: Locale;
  t: Dictionary["gallery"];
  a11y: Dictionary["a11y"];
}) {
  const [index, setIndex] = useState<number | null>(null);
  const [dir, setDir] = useState(1);
  const opener = useRef<HTMLButtonElement | null>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);
  const isRtl = locale === "ar";

  const go = useCallback(
    (step: number) => {
      setDir(step);
      setIndex((i) => (i === null ? i : (i + step + images.length) % images.length));
    },
    [images.length],
  );

  const close = useCallback(() => {
    setIndex(null);
    opener.current?.focus();
  }, []);

  useEffect(() => {
    if (index === null) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    dialog.current?.querySelector<HTMLElement>("button")?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") go(isRtl ? -1 : 1);
      if (e.key === "ArrowLeft") go(isRtl ? 1 : -1);
      if (e.key === "Tab" && dialog.current) {
        const f = [...dialog.current.querySelectorAll<HTMLElement>("button")];
        const i = f.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && i <= 0) {
          e.preventDefault();
          f[f.length - 1].focus();
        } else if (!e.shiftKey && i === f.length - 1) {
          e.preventDefault();
          f[0].focus();
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [index, close, go, isRtl]);

  const current = index === null ? null : images[index];

  return (
    <>
      <div className="masonry">
        {images.map((img, i) => (
          <button
            key={img.src}
            type="button"
            className="masonry__item"
            onClick={(e) => {
              opener.current = e.currentTarget;
              setDir(1);
              setIndex(i);
            }}
            aria-label={`${t.open}: ${img.alt[locale]}`}
          >
            <Image
              src={img.src}
              alt=""
              width={img.width}
              height={img.height}
              quality={70}
              sizes="(min-width: 960px) 33vw, 50vw"
              loading="lazy"
              placeholder={blurOf(img.src) ? "blur" : "empty"}
              blurDataURL={blurOf(img.src)}
            />
          </button>
        ))}
      </div>

      <AnimatePresence>
        {current && index !== null && (
          <m.div
            ref={dialog}
            className="lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={t.label}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: DUR.fast }}
            onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touchX.current === null) return;
              const dx = e.changedTouches[0].clientX - touchX.current;
              touchX.current = null;
              if (Math.abs(dx) > 50) go((dx < 0 ? 1 : -1) * (isRtl ? -1 : 1));
            }}
          >
            <div className="lightbox__bar">
              <span className="mono" aria-live="polite">
                {fill(t.counter, { current: index + 1, total: images.length })}
              </span>
              <button type="button" className="icon-btn" onClick={close} aria-label={a11y.close}>
                <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" fill="none" aria-hidden="true">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
            <div className="lightbox__stage" onClick={(e) => e.target === e.currentTarget && close()}>
              <AnimatePresence mode="popLayout" initial={false} custom={dir}>
                <m.img
                  key={current.src}
                  src={current.src}
                  alt={current.alt[locale]}
                  className="lightbox__img"
                  custom={dir}
                  initial={{ opacity: 0, x: dir * (isRtl ? -60 : 60) }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: dir * (isRtl ? 60 : -60) }}
                  transition={{ duration: DUR.mid }}
                  draggable={false}
                />
              </AnimatePresence>
            </div>
            {current.caption && <p className="lightbox__caption">{current.caption[locale]}</p>}
            {images.length > 1 && (
              <div className="lightbox__nav">
                <button type="button" className="icon-btn" onClick={() => go(-1)} aria-label={a11y.previous}>
                  <Arrow className="flip-ltr" size={18} />
                </button>
                <button type="button" className="icon-btn" onClick={() => go(1)} aria-label={a11y.next}>
                  <Arrow className="flip-rtl" size={18} />
                </button>
              </div>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </>
  );
}
