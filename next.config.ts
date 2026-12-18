import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

// Cache Components is intentionally disabled: almost every UNYDE screen is
// per-user and permission-checked, so classic dynamic rendering is simpler
// and safer (no risk of caching one user's data into a shared shell).
const nextConfig: NextConfig = {
  cacheComponents: false,
  serverExternalPackages: [
    "@huggingface/transformers",
    "onnxruntime-node",
    "unpdf",
    "mammoth",
    "web-push",
    "nodemailer",
  ],
  experimental: {
    serverActions: { bodySizeLimit: "26mb" },
  },
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
