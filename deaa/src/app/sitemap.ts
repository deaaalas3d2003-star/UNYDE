import type { MetadataRoute } from "next";
import { siteUrl } from "@/config/site";
import { projects } from "@/content/projects";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const paths = ["", ...projects.map((p) => `/work/${p.slug}`)];
  return paths.map((path) => ({
    url: `${base}/en${path}`,
    lastModified: new Date(),
    changeFrequency: "monthly",
    priority: path ? 0.7 : 1,
    alternates: { languages: { en: `${base}/en${path}`, ar: `${base}/ar${path}` } },
  }));
}
