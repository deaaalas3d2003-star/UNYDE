import type { Bilingual } from "./projects";

/**
 * Visual gallery. Only DEAA's own images belong here (no stock photography).
 * The gallery section is hidden while this list is empty.
 */
export interface GalleryImage {
  src: string;
  width: number;
  height: number;
  alt: Bilingual;
  caption?: Bilingual;
}

export const gallery: GalleryImage[] = [];
