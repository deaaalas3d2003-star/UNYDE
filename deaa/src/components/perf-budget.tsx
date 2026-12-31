"use client";

import { useEffect } from "react";
import { perfBudget } from "@/lib/perf";

/** Mounts src/lib/perf.ts: the heaviest effects step back on slow devices. */
export function PerfBudget() {
  useEffect(() => perfBudget().stop, []);
  return null;
}
