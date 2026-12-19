"use client";

import { m } from "motion/react";

/** The oversized footer wordmark; its letters rise in as the footer enters. */
export function FooterMark() {
  const letters = ["D", "E", "A", "A"];
  return (
    <m.p
      className="wordmark footer__mark"
      translate="no"
      aria-hidden="true"
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, margin: "0px 0px -5% 0px" }}
    >
      {letters.map((l, i) => (
        <span key={i} className="mask">
          <m.span
            style={{ display: "inline-block" }}
            variants={{ hidden: { y: "100%" }, shown: { y: 0, transition: { delay: i * 0.07, duration: 1.1, ease: [0.16, 1, 0.3, 1] } } }}
          >
            {l}
          </m.span>
        </span>
      ))}
      <m.span
        className="wordmark__reg"
        variants={{ hidden: { opacity: 0 }, shown: { opacity: 1, transition: { delay: 0.4, duration: 0.8 } } }}
      >
        ®
      </m.span>
    </m.p>
  );
}
