import localFont from "next/font/local";

/** Inter variable with the optical-size axis: Inter Display at large sizes. */
export const inter = localFont({
  src: "../fonts/inter-var.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
  preload: true,
});

/** Two weights keep Arabic pages light: 500 resolves to 400, 600 to 700. */
export const arabic = localFont({
  src: [
    { path: "../fonts/plex-arabic-400.woff2", weight: "400" },
    { path: "../fonts/plex-arabic-700.woff2", weight: "700" },
  ],
  variable: "--font-arabic",
  display: "swap",
  // Only Arabic characters: English pages never download these files.
  declarations: [{ prop: "unicode-range", value: "U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF, U+200C-200E" }],
  // Arabic files are only needed on /ar; the browser fetches them on demand.
  preload: false,
});

/**
 * Display face. The brief names Cravelo DEMO, a demo font without a licence
 * for public websites; Bodoni Moda (SIL Open Font License) is the closest
 * free high-contrast editorial display. Swap the file here to change it.
 */
export const display = localFont({
  src: "../fonts/bodoni-moda.woff2",
  variable: "--font-display",
  weight: "400 900",
  display: "swap",
  preload: true,
});

/**
 * Arabic display face for headings on Arabic pages: Reem Kufi, a modern
 * Kufi (SIL Open Font License), variable weight 400–700. Arabic letters only.
 */
export const arabicDisplay = localFont({
  src: "../fonts/reem-kufi-arabic.woff2",
  variable: "--font-arabic-display",
  weight: "400 700",
  display: "swap",
  declarations: [{ prop: "unicode-range", value: "U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF, U+200C-200E" }],
  preload: false,
});
