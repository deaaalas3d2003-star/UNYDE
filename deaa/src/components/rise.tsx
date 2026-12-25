"use client";

import { Fragment, useEffect, useRef } from "react";

/**
 * A title that rises into place word by word from behind a mask, the
 * first time it scrolls into view (or, with `manual`, whenever its parent
 * marks it: the reels do this for the film on screen). Words stay whole,
 * so Arabic keeps its joined letters. The text itself is plain, so screen
 * readers read it as one string. Static with reduced motion (CSS).
 */
export function Rise({
  text,
  as: Tag = "span",
  className = "",
  manual = false,
  id,
}: {
  text: string;
  as?: "span" | "h1" | "h2" | "h3" | "strong";
  className?: string;
  manual?: boolean;
  id?: string;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || manual) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.setAttribute("data-in", "");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [manual]);

  const words = text.split(/\s+/).filter(Boolean);
  return (
    <Tag ref={ref as never} id={id} className={`rise ${className}`} data-rise={manual ? "manual" : ""}>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="rise__mask">
            <span className="rise__word" style={{ "--i": i } as React.CSSProperties}>
              {w}
            </span>
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </Tag>
  );
}
