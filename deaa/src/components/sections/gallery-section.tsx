import { gallery } from "@/content/gallery";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { Gallery } from "../gallery";
import { Reveal } from "../reveal";
import { SectionHead } from "../section-head";

/** Hidden entirely until real images are added to src/content/gallery.ts. */
export function GallerySection({ dict, locale }: { dict: Dictionary; locale: Locale }) {
  if (gallery.length === 0) return null;
  return (
    <section id="gallery" className="section section--tight" aria-labelledby="gallery-title">
      <div className="container">
        <SectionHead label={dict.gallery.label} />
        <Reveal>
          <h2 id="gallery-title" className="h2" style={{ marginBottom: "clamp(40px, 5vw, 72px)" }}>
            {dict.gallery.title}
          </h2>
        </Reveal>
        <Gallery images={gallery} locale={locale} t={dict.gallery} a11y={dict.a11y} />
      </div>
    </section>
  );
}
