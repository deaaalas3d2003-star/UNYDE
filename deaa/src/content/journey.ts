import type { Bilingual } from "./projects";

/**
 * Personal journey. Add only verified entries. Groups with no entries are
 * hidden, and the whole section is hidden while every group is empty.
 */
export type JourneyGroup =
  | "education"
  | "certifications"
  | "milestones"
  | "projects"
  | "experience"
  | "goals";

export interface JourneyEntry {
  group: JourneyGroup;
  /** e.g. "2025" or "2024 — 2026". */
  period: string;
  title: Bilingual;
  place?: Bilingual;
  description?: Bilingual;
}

export const journeyOrder: JourneyGroup[] = [
  "education",
  "certifications",
  "milestones",
  "projects",
  "experience",
  "goals",
];

export const journey: JourneyEntry[] = [];
