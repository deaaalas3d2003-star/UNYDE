"use client";

import { m, useReducedMotion } from "motion/react";
import { DUR, EASE } from "@/lib/motion";


/**
 * Reveals text one letter or one word at a time: from low opacity, a 10px
 * blur and a 10px drop, into place. With reduced motion it renders at rest.
 *
 * Letter mode hides the split copy from assistive tech and exposes the
 * plain string instead, so screen readers never spell a word out.
 */
export function SplitText({
  text,
  by = "word",
  delay = 0,
  stagger,
  duration = 1.2,
  className,
}: {
  text: string;
  by?: "word" | "letter";
  delay?: number;
  stagger?: number;
  duration?: number;
  className?: string;
}) {
  const reduce = useReducedMotion() ?? false;
  // Arabic letters join: split them and the word falls apart. Arabic text
  // always goes by word.
  const mode = by === "letter" && /[\u0600-\u06FF]/.test(text) ? "word" : by;
  const step = stagger ?? (mode === "letter" ? 0.06 : 0.08);
  let n = 0;
  const piece = (part: string, key: string | number) => {
    const index = n++;
    return (
      <m.span
        key={key}
        className="split__part"
        style={{ "--i": index } as React.CSSProperties}
        initial={reduce ? false : { opacity: 0.05, filter: "blur(10px)", y: 10 }}
        animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
        transition={{ delay: delay + index * step, duration, ease: EASE }}
      >
        {part}
      </m.span>
    );
  };

  if (mode === "letter") {
    // Letters, grouped by word so a line never breaks inside one.
    const pieces = text.split(/(\s+)/).map((word, i) =>
      /^\s*$/.test(word) ? (
        word
      ) : (
        <span key={i} className="split__word">
          {[...word].map((ch, j) => piece(ch, j))}
        </span>
      ),
    );
    return (
      <span className={className}>
        <span className="sr-only">{text}</span>
        <span aria-hidden="true">{pieces}</span>
      </span>
    );
  }
  const pieces = text.split(/(\s+)/).map((part, i) => (/^\s+$/.test(part) ? part : piece(part, i)));
  return <span className={className}>{pieces}</span>;
}

/** Fades a single block in after a delay (used for the sequential social links). */
export function FadeIn({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion() ?? false;
  return (
    <m.span
      className={className ? `fade-in ${className}` : "fade-in"}
      initial={reduce ? false : { opacity: 0, filter: "blur(6px)", y: 8 }}
      animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
      transition={{ delay, duration: DUR.slow, ease: EASE }}
    >
      {children}
    </m.span>
  );
}
