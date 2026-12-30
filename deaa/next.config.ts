import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [70, 80],
    deviceSizes: [390, 640, 828, 1080, 1280, 1600, 1920],
    // On Cloudflare (Workers Builds sets WORKERS_CI) there is no image
    // optimizer without a paid binding: the images are served as they are.
    unoptimized: process.env.WORKERS_CI === "1",
  },
  // The CVs' earlier file names keep working for anyone who saved them.
  async redirects() {
    return [
      { source: "/cv/DEAA-CV-en.pdf", destination: "/cv/Deaa-Alasad-CV-EN.pdf", permanent: true },
      { source: "/cv/DEAA-CV-ar.pdf", destination: "/cv/Deaa-Alasad-CV-AR.pdf", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/assets/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
