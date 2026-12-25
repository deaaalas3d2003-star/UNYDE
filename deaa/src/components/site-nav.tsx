"use client";

import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { DUR, EASE } from "@/lib/motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { isLocale, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { LangSwitch } from "./lang-switch";
import { ThemeToggle } from "./theme-toggle";
import { SoundToggle } from "./sound-toggle";
import { DeaaMark } from "./deaa-mark";

type Key = "home" | "work" | "about" | "contact";
const KEYS: Key[] = ["home", "work", "about", "contact"];

/** Path without its locale prefix: "/en/work/x" and "/work/x" both give "/work/x". */
function stripLocale(pathname: string) {
  const parts = pathname.split("/");
  if (isLocale(parts[1] ?? "")) parts.splice(1, 1);
  const rest = parts.join("/");
  return rest === "" ? "/" : rest;
}

function activeKey(path: string): Key | null {
  if (path === "/") return "home";
  const first = path.split("/")[1];
  return (KEYS as string[]).includes(first) ? (first as Key) : null;
}

/**
 * Floating glass navigation. Desktop and tablet: one bar with the four
 * sections. Phones: a compact bar (DEAA® and a menu button) whose panel
 * opens upwards.
 */
export function SiteNav({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const pathname = usePathname() ?? "/";
  const path = stripLocale(pathname);
  const active = activeKey(path);
  const other: Locale = locale === "en" ? "ar" : "en";
  const alternate = `/${other}${path === "/" ? "" : path}`;
  const href = (k: Key) => (k === "home" ? `/${locale}` : `/${locale}/${k}`);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion() ?? false;

  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLElement>("a")?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    }
    function onPointer(e: PointerEvent) {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !toggle.current?.contains(t)) setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  const lang = (
    <LangSwitch
      locale={locale}
      href={alternate}
      label={other === "ar" ? "ع" : "EN"}
      title={dict.a11y.switchTo}
      className="navlang"
    />
  );

  const theme = <ThemeToggle toLight={dict.a11y.toLight} toDark={dict.a11y.toDark} className="navlang navtheme" />;
  const sound = <SoundToggle label={dict.a11y.sounds} className="navlang navsound" />;

  return (
    <nav className="sitenav" aria-label={dict.a11y.mainNav}>
      {/* Wide screens */}
      <div className="dock glass glass--nav">
        <Link href={`/${locale}`} className="dock__brand" aria-label={`DEAA® — ${dict.nav.home}`}>
          <DeaaMark />
        </Link>
        <span className="dock__rule" aria-hidden="true" />
        <ul
          className="dock__links"
          style={{ "--active": active ? KEYS.indexOf(active) : -1 } as React.CSSProperties}
        >
          {/* One marker that glides to the current page (the four links are equal columns). */}
          {active && <li className="dock__indicator" aria-hidden="true" />}
          {KEYS.map((k) => (
            <li key={k}>
              <Link
                href={href(k)}
                className="dock__link"
                aria-current={active === k ? "page" : undefined}
              >
                {dict.nav[k]}
              </Link>
            </li>
          ))}
        </ul>
        <span className="dock__rule" aria-hidden="true" />
        {lang}
        {theme}
        {sound}
      </div>

      {/* Phones */}
      <div className="mnav">
        <AnimatePresence>
          {open && (
            <m.div
              ref={panel}
              id="mnav-panel"
              className="mnav__panel glass glass--nav"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scaleY: 0.92 }}
              animate={{ opacity: 1, y: 0, scaleY: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scaleY: 0.96 }}
              transition={{ duration: reduce ? 0.01 : DUR.mid, ease: EASE }}
            >
              <ul className="mnav__links">
                {KEYS.map((k, i) => (
                  <li key={k}>
                    <Link
                      href={href(k)}
                      className="mnav__link"
                      aria-current={active === k ? "page" : undefined}
                      onClick={() => setOpen(false)}
                    >
                      <span className="mnav__num latin" aria-hidden="true">
                        0{i + 1}
                      </span>
                      {dict.nav[k]}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mnav__foot">
                {theme}
                {sound}
                {lang}
              </div>
            </m.div>
          )}
        </AnimatePresence>
        <div className="mnav__bar glass glass--nav">
          <Link href={`/${locale}`} className="mnav__brand" aria-label={`DEAA® — ${dict.nav.home}`}>
            <DeaaMark />
          </Link>
          {/* Where you are, beside the logo (the menu needn't be opened to know). */}
          {active && active !== "home" && (
            <span key={active} className="mnav__page" aria-hidden="true">
              {dict.nav[active]}
            </span>
          )}
          <button
            ref={toggle}
            type="button"
            className="mnav__toggle"
            aria-expanded={open}
            aria-controls={open ? "mnav-panel" : undefined}
            onClick={() => setOpen((o) => !o)}
          >
            <span className="sr-only">{open ? dict.a11y.closeMenu : dict.a11y.openMenu}</span>
            <span className="mnav__icon" data-open={open} aria-hidden="true">
              <span />
              <span />
            </span>
          </button>
        </div>
      </div>
    </nav>
  );
}
