"use client";

import { useEffect, useRef } from "react";
import { story } from "@/lib/story";

/** Mounts src/lib/story.ts on the section it sits in. */
export function Story() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => story(ref.current?.closest<HTMLElement>(".path") ?? null).stop, []);
  return <span ref={ref} hidden />;
}
