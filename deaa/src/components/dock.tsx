"use client";

import { AnimatePresence, m } from "motion/react";
import { useEffect, useState } from "react";
import { socialById } from "@/config/site";
import type { Dictionary } from "@/i18n";
import { SocialIcon } from "./social-icon";

/**
 * Mobile-only bar that keeps the main contact actions one tap away once the
 * hero has scrolled out of view. It steps aside while the connect section,
 * the contact section or the footer is on screen.
 */
export function Dock({ dict, base }: { dict: Dictionary; base: string }) {
  const [visible, setVisible] = useState(false);
  const ids = ["instagram", "whatsapp"] as const;
  const links = ids.map((id) => socialById(id)).filter((s) => !!s);

  useEffect(() => {
    const hero = document.getElementById("home");
    const stoppers = ["connect", "contact"]
      .map((id) => document.getElementById(id))
      .concat(document.querySelector("footer"))
      .filter((el): el is HTMLElement => !!el);
    const state = { pastHero: !hero, blocked: new Set<Element>() };
    const update = () => setVisible(state.pastHero && state.blocked.size === 0);

    const heroIo = hero
      ? new IntersectionObserver(([e]) => {
          state.pastHero = !e.isIntersecting;
          update();
        }, { threshold: 0, rootMargin: "-60% 0px 0px 0px" })
      : null;
    if (hero) heroIo!.observe(hero);

    const stopIo = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) state.blocked.add(e.target);
        else state.blocked.delete(e.target);
      }
      update();
    });
    stoppers.forEach((s) => stopIo.observe(s));
    update();
    return () => {
      heroIo?.disconnect();
      stopIo.disconnect();
    };
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <m.nav
          className="dock"
          aria-label={dict.a11y.quickConnect}
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <a href={`${base}#connect`} className="dock__cta">
            {dict.nav.connect}
          </a>
          {links.map((s) => (
            <a
              key={s.id}
              href={s.url}
              className="dock__icon"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${dict.connect.actions[s.id]} (${dict.a11y.opensNewTab})`}
            >
              <SocialIcon id={s.id} />
            </a>
          ))}
        </m.nav>
      )}
    </AnimatePresence>
  );
}
