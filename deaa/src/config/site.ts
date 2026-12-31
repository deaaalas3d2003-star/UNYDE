/**
 * Single source of truth for DEAA's personal information and links.
 * Update a value here and every component (navigation, hero quick links,
 * connect cards, contact section, footer, vCard, SEO) picks it up.
 *
 * A social entry whose `url` is null is hidden everywhere automatically.
 */

export type SocialId = "instagram" | "whatsapp" | "snapchat" | "email" | "linkedin" | "telegram";

export interface SocialLink {
  id: SocialId;
  /** Brand name, never translated. */
  label: string;
  /** Public handle or value shown under the label. null = show no handle. */
  handle: string | null;
  /** Destination. null = not available yet, so the link is not rendered. */
  url: string | null;
}

export const site = {
  brand: "DEAA",
  /** Full name, for search engines and the CV (the brand stays DEAA). */
  name: "Deaa Alasad",
  nameAr: "ضياء الأسعد",
  statement: "3D Artist. Graphic Designer. Always Learning.",
  email: "deaa.alasad.nft@gmail.com",
  whatsappNumber: "+962781205234",
  whatsappDisplay: "+962 78 120 5234",
  location: { en: "Based in Jordan", ar: "مقيم في الأردن" },
  /** Shown on the home page. Update it on each birthday. */
  age: 23,
  /** Shown on the home page beside the age, in centimetres and kilograms. */
  height: 183,
  weight: 60,
  /**
   * Where the QR code on the back of the business card points. null = not
   * live yet: the card shows a placeholder pattern that scans to nothing.
   * Set it to the real address (e.g. "https://deaa.com") once the site is
   * deployed, and the card shows a real, scannable code.
   */
  // The live site on Vercel (confirmed by DEAA, 30 Dec 2026).
  qrUrl: "https://deaaalasad.vercel.app" as string | null,
  /** Time zone of the live clock on the home page. */
  timeZone: "Asia/Amman",
  /** Transparent cutout of the owner's photograph (background removed, face untouched). */
  portrait: { src: "/assets/portrait/deaa-cutout.png", width: 1254, height: 1254 },
  /** Second photograph, used on the About page. */
  /** Metallic background (from the design brief's reference asset). */
  background: { src: "/assets/background/metallic.jpg", width: 2464, height: 1856 },
} as const;

export const socials: SocialLink[] = [
  {
    id: "instagram",
    label: "Instagram",
    handle: "@deaa.alasad",
    url: "https://www.instagram.com/deaa.alasad/",
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    handle: site.whatsappDisplay,
    url: "https://wa.me/962781205234",
  },
  {
    id: "snapchat",
    label: "Snapchat",
    handle: null,
    url: "https://snapchat.com/t/Y1d0RjZg",
  },
  {
    id: "email",
    label: "Email",
    handle: site.email,
    url: `mailto:${site.email}`,
  },
  // Not available yet: add the real URL and the link appears everywhere.
  { id: "linkedin", label: "LinkedIn", handle: null, url: null },
  { id: "telegram", label: "Telegram", handle: null, url: null },
];

/** Social links that have a real destination, in display order. */
export const activeSocials = socials.filter(
  (s): s is SocialLink & { url: string } => typeof s.url === "string" && s.url.length > 0,
);

/**
 * The link to open for a social entry in a given language. WhatsApp opens
 * the chat with a first line already written (the visitor can change it
 * before sending).
 */
const whatsappHello = {
  en: "Hi DEAA, I saw your portfolio and I'd like to talk.",
  ar: "مرحباً DEAA، شاهدت موقعك وأودّ التواصل معك.",
} as const;

export function hrefFor(s: { id: SocialId; url: string | null }, locale: "en" | "ar") {
  if (s.id === "whatsapp" && s.url) return `${s.url}?text=${encodeURIComponent(whatsappHello[locale])}`;
  return s.url ?? undefined;
}

export function socialById(id: SocialId) {
  return activeSocials.find((s) => s.id === id);
}

/**
 * The public URL of the site. Set NEXT_PUBLIC_SITE_URL once the permanent
 * domain exists. On Vercel, the production domain is picked up automatically.
 */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  // Netlify (the second address) gives its main address as URL.
  if (process.env.NETLIFY === "true" && process.env.URL) return process.env.URL.replace(/\/+$/, "");
  // Cloudflare (the second address): canonical links point at the main site.
  if (process.env.WORKERS_CI === "1") return "https://deaaalasad.vercel.app";
  return "http://localhost:3000";
}
