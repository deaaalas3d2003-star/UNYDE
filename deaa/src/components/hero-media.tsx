"use client";

import { m, useScroll, useTransform } from "motion/react";
import Image from "next/image";
import { useRef } from "react";
import { site } from "@/config/site";

const COLS = 5;
const ROWS = 6;

/** Portrait with a subtle scroll parallax and the diagonal tile reveal. */
export function HeroMedia({ alt }: { alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);
  const scale = useTransform(scrollYProgress, [0, 1], [1.04, 1.14]);

  const tiles = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      tiles.push(<span key={`${r}-${c}`} style={{ ["--d" as string]: r + c }} />);
    }
  }

  return (
    <div className="hero__media" ref={ref}>
      <m.div className="hero__img-wrap" style={{ y, scale }}>
        <Image
          src={site.portrait.src}
          alt={alt}
          fill
          priority
          fetchPriority="high"
          quality={80}
          sizes="(min-width: 960px) 44vw, 100vw"
          className="hero__img"
        />
      </m.div>
      <div className="tiles" aria-hidden="true" style={{ ["--cols" as string]: COLS, ["--rows" as string]: ROWS }}>
        {tiles}
      </div>
    </div>
  );
}
