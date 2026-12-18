import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "UNYDE",
    short_name: "UNYDE",
    description: "Your University. Your Courses. Your AI. — منصتك الجامعية الذكية",
    start_url: "/home",
    scope: "/",
    display: "standalone",
    background_color: "#f7f8fb",
    theme_color: "#101b36",
    lang: "ar",
    dir: "auto",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
