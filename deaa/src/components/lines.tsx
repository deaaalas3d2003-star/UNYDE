"use client";

import { useEffect } from "react";
import { lines } from "@/lib/lines";

/** Mounts src/lib/lines.ts: the rules between rows draw themselves into view. */
export function Lines() {
  useEffect(() => lines().stop, []);
  return null;
}
