"use client";

import { useEffect } from "react";
import { pathLift } from "@/lib/path-lift";

/** Mounts src/lib/path-lift.ts: the Path's station in the middle stands forward. */
export function PathLift() {
  useEffect(() => pathLift().stop, []);
  return null;
}
