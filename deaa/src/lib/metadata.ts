import type { Metadata } from "next";
import { activeSocials, site, siteUrl } from "@/config/site";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";

/** Shared metadata for a localized path such as "" (home) or "/work/slug". */
export function buildMetadata(
  locale: Locale,
  path = "",
  overrides: {
    title?: string;
    description?: string;
    /** false: the page has its own picture (an opengraph-image file next to it). */
    image?: false;
    type?: "website" | "article";
  } = {},
): Metadata {
  const t = getDictionary(locale).meta;
  const title = overrides.title ?? t.title;
  const description = overrides.description ?? t.description;
  return {
    metadataBase: new URL(siteUrl()),
    title,
    description,
    applicationName: site.brand,
    authors: [{ name: site.name }],
    creator: site.name,
    alternates: {
      canonical: `/${locale}${path}`,
      languages: { en: `/en${path}`, ar: `/ar${path}`, "x-default": path ? `/en${path}` : "/" },
    },
    openGraph: {
      type: overrides.type ?? "website",
      siteName: site.brand,
      title,
      description,
      url: `/${locale}${path}`,
      locale: locale === "ar" ? "ar_JO" : "en_US",
      alternateLocale: locale === "ar" ? ["en_US"] : ["ar_JO"],
      ...(overrides.image === false ? {} : { images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: t.ogAlt }] }),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(overrides.image === false ? {} : { images: ["/og-image.jpg"] }),
    },
    formatDetection: { telephone: false, email: false, address: false },
    // Google Search Console: proves the site is DEAA's (keep it, or Google stops trusting it).
    verification: { google: "20uYgqOu-EQIeVr-uUt4IVb1qA7OYO8rmh4XvULoWTw" },
  };
}

/** schema.org Person, from the official details only. */
export function personJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: site.name,
    alternateName: [site.brand, site.nameAr],
    description: site.statement,
    url: siteUrl(),
    image: `${siteUrl()}${site.portrait.src}`,
    email: `mailto:${site.email}`,
    affiliation: { "@type": "CollegeOrUniversity", name: "The Hashemite University" },
    knowsAbout: ["Digital design", "Artificial intelligence", "Graphic design", "Brand identity", "3D design"],
    sameAs: activeSocials.filter((s) => s.id !== "email" && s.id !== "whatsapp").map((s) => s.url),
  };
}
