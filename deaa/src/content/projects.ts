/**
 * Portfolio data. Add a project object to `projects` and it appears on the
 * home page grid, gets its own page at /[lang]/work/[slug], joins the
 * sitemap, and is linked to its previous and next neighbours.
 *
 * Images go in /public/images/work/<slug>/ and are referenced by path.
 * Only real work belongs here. If a piece is a concept or a study, set
 * `conceptual: true` and it is labelled "Conceptual work" in the interface.
 */

export const categories = [
  "brand-identity",
  "graphic-design",
  "digital-design",
  "ai-visual-art",
  "3d-design",
  "photography",
  "creative-experiments",
  "web-design",
] as const;

export type Category = (typeof categories)[number];

/** Text that has both languages. */
export interface Bilingual {
  en: string;
  ar: string;
}

export interface ProjectImage {
  src: string;
  width: number;
  height: number;
  alt: Bilingual;
}

export interface Project {
  slug: string;
  title: Bilingual;
  category: Category;
  year: string;
  /** One or two sentences for the grid and the page intro. */
  summary: Bilingual;
  /** Longer description shown on the project page. */
  description: Bilingual;
  cover: ProjectImage;
  gallery: ProjectImage[];
  /** Short facts such as Role, Tools, Duration. Only real values. */
  details: { label: Bilingual; value: Bilingual }[];
  /** Ordered steps of the creative process. */
  process: { title: Bilingual; body: Bilingual }[];
  conceptual?: boolean;
}

export const projects: Project[] = [];

export function getProject(slug: string) {
  return projects.find((p) => p.slug === slug);
}

export function getNeighbours(slug: string) {
  const i = projects.findIndex((p) => p.slug === slug);
  if (i === -1 || projects.length < 2) return { prev: undefined, next: undefined };
  return {
    prev: projects[(i - 1 + projects.length) % projects.length],
    next: projects[(i + 1) % projects.length],
  };
}

/** Categories that have at least one project, in canonical order. */
export function usedCategories(): Category[] {
  return categories.filter((c) => projects.some((p) => p.category === c));
}
