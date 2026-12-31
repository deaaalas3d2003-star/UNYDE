"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { isLocale, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { navSpy, type SpyKey } from "@/lib/nav-spy";
import { DeaaMark } from "./deaa-mark";
import { ShareSite } from "./share-site";

type Key = SpyKey;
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
 * Floating glass bar at the top of the screen, the same on phones and wide
 * screens: the logo and the four sections of the one-page home. It steps
 * aside while you scroll down (bar-hide) and, on the home page, lights the
 * section on screen (nav-spy). While the page scrolls it shrinks to a clear
 * capsule (bar-hide, globals.css). The language, the theme and the sounds
 * are at the foot of every page (site-foot).
 */
export function SiteNav({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const pathname = usePathname() ?? "/";
  const path = stripLocale(pathname);
  const home = path === "/";
  const [spied, setSpied] = useState<Key>("home");
  const active = home ? spied : activeKey(path);
  const href = (k: Key) => (k === "home" ? `/${locale}` : `/${locale}#${k}`);

  useEffect(() => {
    if (!home) return;
    const spy = navSpy(setSpied);
    return () => spy.stop();
  }, [home]);

  return (
    <nav className="sitenav" aria-label={dict.a11y.mainNav}>
      <div className="dock glass glass--nav">
        <Link href={`/${locale}`} className="dock__brand" aria-label={`DEAA — ${dict.nav.home}`}>
          <DeaaMark />
        </Link>
        <span className="dock__rule" aria-hidden="true" />
        {/* While the page scrolls the bar shrinks to a capsule: the logo and
            the name of the section on screen. */}
        <span className="dock__now" aria-hidden="true">
          {active ? dict.nav[active] : ""}
        </span>
        <ul
          className="dock__links"
          data-active={active ?? undefined}
          style={{ "--active": active ? KEYS.indexOf(active) : -1 } as React.CSSProperties}
        >
          {/* One marker that glides to the section on screen (the links are equal columns). */}
          {active && <li className="dock__indicator" aria-hidden="true" />}
          {KEYS.map((k) => (
            <li key={k} data-key={k}>
              <Link
                href={href(k)}
                className="dock__link"
                data-key={k}
                aria-current={active === k ? (home ? "location" : "page") : undefined}
              >
                {dict.nav[k]}
              </Link>
            </li>
          ))}
        </ul>
        <span className="dock__rule dock__rule--end" aria-hidden="true" />
        <ShareSite t={dict.contact.share} />
      </div>
    </nav>
  );
}
