"use client";

import { AnimatePresence, m } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { activeSocials } from "@/config/site";
import { LOCALE_COOKIE, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { Magnetic } from "./magnetic";
import { SocialIcon } from "./social-icon";
import { Wordmark } from "./wordmark";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

interface NavProps {
  locale: Locale;
  dict: Pick<Dictionary, "nav" | "a11y">;
  /** "" on the home page (pure hash links), "/en" or "/ar" elsewhere. */
  base: string;
  /** Same page in the other language, e.g. "/ar" or "/ar/work/slug". */
  alternateHref: string;
}

export function Nav({ locale, dict, base, alternateHref }: NavProps) {
  const items = [
    { id: "home", label: dict.nav.home },
    { id: "about", label: dict.nav.about },
    { id: "work", label: dict.nav.portfolio },
    { id: "contact", label: dict.nav.contact },
  ];

  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string>(base ? "" : "home");
  const burgerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const linksRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Scroll spy: the section crossing the upper third of the viewport is active.
  useEffect(() => {
    if (base) return;
    const sections = ["home", "about", "work", "connect", "contact"]
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => !!el);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            const id = e.target.id === "connect" ? "contact" : e.target.id;
            setActive(id);
          }
        }
      },
      { rootMargin: "-35% 0px -60% 0px" },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [base]);

  const measure = useCallback(() => {
    const wrap = linksRef.current;
    if (!wrap) return;
    const el = wrap.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!el) return setPill(null);
    setPill({ left: el.offsetLeft, width: el.offsetWidth });
  }, [active]);

  useIsoLayoutEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  // Mobile menu: scroll lock, Escape to close, focus kept inside.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    const first = menuRef.current?.querySelector<HTMLElement>("a, button");
    first?.focus();

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        burgerRef.current?.focus();
      }
      if (e.key === "Tab" && menuRef.current) {
        const focusables = [
          burgerRef.current,
          ...menuRef.current.querySelectorAll<HTMLElement>("a, button"),
        ].filter(Boolean) as HTMLElement[];
        const i = focusables.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && i <= 0) {
          e.preventDefault();
          focusables[focusables.length - 1].focus();
        } else if (!e.shiftKey && i === focusables.length - 1) {
          e.preventDefault();
          focusables[0].focus();
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 960px)");
    const close = () => mq.matches && setOpen(false);
    mq.addEventListener("change", close);
    return () => mq.removeEventListener("change", close);
  }, []);

  function rememberLocale(next: Locale) {
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
  }

  const other: Locale = locale === "en" ? "ar" : "en";

  function onSwitch(e: React.MouseEvent<HTMLAnchorElement>) {
    rememberLocale(other);
    if (window.location.hash) {
      e.preventDefault();
      window.location.href = alternateHref + window.location.hash;
    }
  }

  const langSwitch = (
    <a
      href={alternateHref}
      hrefLang={other}
      onClick={onSwitch}
      className="lang-switch"
    >
      <span className="sr-only" lang={other} style={{ fontFamily: "system-ui, sans-serif" }}>
        {dict.a11y.switchTo}
      </span>
      <span aria-hidden="true" style={{ display: "contents" }}>
        {locale === "en" ? <b>EN</b> : <span>EN</span>}
        <i>/</i>
        {locale === "ar" ? <b>AR</b> : <span>AR</span>}
      </span>
    </a>
  );

  return (
    <>
      <header className="nav" data-scrolled={scrolled || open}>
        <div className="container nav__inner">
          <a href={`${base}#home`} className="brand-link" aria-label="DEAA® — Home" onClick={() => setOpen(false)}>
            <Wordmark />
          </a>

          <nav aria-label={dict.a11y.mainNav}>
            <div className="nav__links" ref={linksRef} style={{ position: "relative", isolation: "isolate" }}>
              {pill && (
                <m.span
                  className="nav__pill"
                  aria-hidden="true"
                  initial={false}
                  animate={{ left: pill.left, width: pill.width }}
                  transition={{ type: "spring", stiffness: 380, damping: 34 }}
                  style={{ right: "auto", top: 5, bottom: 5, position: "absolute" }}
                />
              )}
              {items.map((it) => (
                <a
                  key={it.id}
                  data-id={it.id}
                  href={`${base}#${it.id}`}
                  className="nav__link"
                  aria-current={active === it.id ? "true" : undefined}
                >
                  <span>{it.label}</span>
                </a>
              ))}
            </div>
          </nav>

          <div className="nav__end">
            {langSwitch}
            <span className="nav__cta">
              <Magnetic>
                <a href={`${base}#connect`} className="btn btn--primary" style={{ ["--h" as string]: "46px" }}>
                  {dict.nav.connect}
                </a>
              </Magnetic>
            </span>
            <button
              ref={burgerRef}
              type="button"
              className="burger"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? dict.a11y.closeMenu : dict.a11y.openMenu}
              onClick={() => setOpen((v) => !v)}
            >
              <span className="burger__lines" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <m.div
            id="mobile-menu"
            ref={menuRef}
            className="menu"
            role="dialog"
            aria-modal="true"
            aria-label={dict.a11y.mainNav}
            initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
            exit={{ clipPath: "inset(0% 0% 100% 0%)" }}
            transition={{ duration: 0.7, ease: [0.65, 0, 0.35, 1] }}
          >
            <div className="container" style={{ display: "flex", flexDirection: "column", flex: 1 }}>
              <ul className="menu__list">
                {[...items, { id: "connect", label: dict.nav.connect }].map((it, i) => (
                  <li key={it.id} className="menu__item">
                    <m.a
                      href={`${base}#${it.id}`}
                      className="menu__link"
                      onClick={() => setOpen(false)}
                      initial={{ y: "100%" }}
                      animate={{ y: 0 }}
                      exit={{ y: "100%", transition: { duration: 0.3 } }}
                      transition={{ delay: 0.22 + i * 0.06, duration: 0.8 }}
                    >
                      {it.label}
                      <small className="mono">0{i + 1}</small>
                    </m.a>
                  </li>
                ))}
              </ul>
              <m.div
                className="menu__foot"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ delay: 0.55, duration: 0.7 }}
              >
                <div className="menu__socials">
                  {activeSocials.map((s) => (
                    <a
                      key={s.id}
                      href={s.url}
                      className="icon-btn"
                      {...(s.id === "email" ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                      aria-label={s.id === "email" ? s.label : `${s.label} (${dict.a11y.opensNewTab})`}
                    >
                      <SocialIcon id={s.id} />
                    </a>
                  ))}
                </div>
                <div>{langSwitch}</div>
              </m.div>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </>
  );
}
