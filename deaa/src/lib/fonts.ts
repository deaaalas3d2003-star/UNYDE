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
