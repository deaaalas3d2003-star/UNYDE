import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { LETTERS } from "@/components/deaa-mark";
import { getProject, projects } from "@/content/projects";
import { locales } from "@/i18n/config";
import { siteUrl } from "@/config/site";

/**
 * The picture a shared link shows (WhatsApp, Instagram, X…): the work's
 * own poster, framed on a dark ground lit in its colour, with the logo.
 * No text in the picture: the apps print the page's title and summary
 * under it, in the reader's language. Made once, at build time.
 */
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "DEAA";

export function generateStaticParams() {
  return locales.flatMap((lang) => projects.map((p) => ({ lang, slug: p.slug })));
}

export default async function Image({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { slug } = await params;
  const p = getProject(slug);
  const src = p?.cover.src ?? "/og-image.jpg";
  // No files on Cloudflare (the second address): fetch the same poster from the main site there.
  const data = await readFile(join(process.cwd(), "public", src)).catch(async () =>
    Buffer.from(await (await fetch(`${siteUrl()}${src}`)).arrayBuffer()),
  );
  const pic = `data:image/jpeg;base64,${data.toString("base64")}`;
  const tint = (p?.tint ?? [200, 200, 200]).join(",");
  const w = p?.cover.width ?? 1200;
  const h = p?.cover.height ?? 630;
  // The poster fits a 540 px tall frame, never wider than 760 px.
  const ph = Math.min(540, (760 * h) / w);
  const pw = (ph * w) / h;

  return new ImageResponse(
    (
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#080808",
          backgroundImage: `radial-gradient(ellipse 70% 90% at 50% 50%, rgba(${tint},0.36) 0%, rgba(${tint},0.18) 35%, rgba(${tint},0.06) 65%, rgba(8,8,8,0) 100%)`,
        }}
      >
        {/* Centred, so the square crop some apps make still shows the whole work. */}
        <div
          style={{
            display: "flex",
            padding: 14,
            borderRadius: 8,
            border: "1px solid rgba(255,255,255,0.16)",
            background: "rgba(255,255,255,0.05)",
            boxShadow: "0 40px 80px rgba(0,0,0,0.6)",
          }}
        >
          <img src={pic} width={pw} height={ph} style={{ borderRadius: 3, objectFit: "cover" }} alt="" />
        </div>
        <svg
          width="150"
          height="62"
          viewBox="0 4 262 108"
          style={{ position: "absolute", right: 56, bottom: 48 }}
        >
          {LETTERS.map((d) => (
            <path key={d} d={d} fill="none" stroke="#ffffff" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </svg>
      </div>
    ),
    size,
  );
}
