"use client";

import { useSyncExternalStore } from "react";

export type Theme = "dark" | "light";
const KEY = "deaa-theme";
const COLORS: Record<Theme, string> = { dark: "#080808", light: "#e9e9e9" };

function current(): Theme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function subscribe(cb: () => void) {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}

function setTheme(next: Theme) {
  const root = document.documentElement;
  root.dataset.theme = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {}
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", COLORS[next]);
}

/**
 * Dark / light switch. The new theme spreads from the button in a growing
 * circle (a view transition of the whole page); without view transitions
 * or with reduced motion it simply switches. Saved in localStorage and set
 * before the first paint by the script in the layout, so there is no flash.
 */
export function ThemeToggle({
  toLight,
  toDark,
  className,
  text,
}: {
  toLight: string;
  toDark: string;
  className?: string;
  /** A short word shown beside the icon (the page's foot); the full label stays for screen readers. */
  text?: string;
}) {
  // The server cannot know the saved theme: render the dark state, then correct it.
  const theme = useSyncExternalStore(subscribe, current, () => "dark" as Theme);
  const next: Theme = theme === "dark" ? "light" : "dark";

  function onClick(e: React.MouseEvent<HTMLButtonElement>) {
    const root = document.documentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !document.startViewTransition) {
      setTheme(next);
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.style.setProperty("--vt-x", `${x}px`);
    root.style.setProperty("--vt-y", `${y}px`);
    root.style.setProperty("--vt-r", `${radius}px`);
    root.setAttribute("data-theming", "");
    const vt = document.startViewTransition(() => setTheme(next));
    vt.finished.finally(() => root.removeAttribute("data-theming"));
  }

  return (
    <button type="button" className={className} onClick={onClick} data-theme-toggle={theme}>
      <span className="sr-only">{theme === "dark" ? toLight : toDark}</span>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        {theme === "dark" ? (
          <>
            <circle cx="12" cy="12" r="4.2" />
            <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
          </>
        ) : (
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
        )}
      </svg>
      {text && (
        <span className="navword" aria-hidden="true">
          {text}
        </span>
      )}
    </button>
  );
}
