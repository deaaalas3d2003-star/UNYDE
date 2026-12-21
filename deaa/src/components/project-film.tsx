"use client";

import { ViewTransition, useEffect, useRef } from "react";
import { blurOf } from "@/content/blur";
import { ambient } from "@/lib/ambient";
import type { Rgb } from "@/lib/ambient";

/**
 * The full film on its page, with its light glowing around it and onto
 * the page, and the scene buttons (rendered by the server, inside) wired
 * to jump to each moment.
 */
export function ProjectFilm({
  slug,
  src,
  poster,
  width,
  height,
  label,
  tint,
  children,
}: {
  slug: string;
  src: string;
  poster: string;
  width: number;
  height: number;
  label: string;
  tint: Rgb;
  children?: React.ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    const video = el.querySelector("video")!;
    const handle = ambient(video, el.querySelector("canvas")!, tint);
    const scenes = [...el.querySelectorAll<HTMLElement>("[data-at]")];
    const onClick = (e: MouseEvent) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>("[data-at]");
      if (!b) return;
      video.currentTime = Number(b.dataset.at);
      video.play().catch(() => {});
    };
    const onTime = () => {
      let on = -1;
      scenes.forEach((s, i) => {
        if (video.currentTime + 0.05 >= Number(s.dataset.at)) on = i;
      });
      scenes.forEach((s, i) => s.toggleAttribute("data-on", i === on));
    };
    el.addEventListener("click", onClick);
    video.addEventListener("timeupdate", onTime);
    return () => {
      handle.stop();
      el.removeEventListener("click", onClick);
      video.removeEventListener("timeupdate", onTime);
    };
  }, [tint]);

  return (
    <div className="pfilm" ref={root} style={{ "--tint": tint.join(" ") } as React.CSSProperties}>
      <div className="pfilm__screen">
        <canvas className="pfilm__glow" aria-hidden="true" />
        {/* The same name as the film's reel on the Work page: one morphs into the other. */}
        <ViewTransition name={`film-${slug}`} share="morph" default="none">
          <video
            src={src}
            poster={poster}
            width={width}
            height={height}
            controls
            playsInline
            preload="metadata"
            aria-label={label}
            style={{ backgroundImage: blurOf(poster) && `url(${blurOf(poster)})` }}
          />
        </ViewTransition>
      </div>
      {children}
    </div>
  );
}
