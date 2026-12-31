import Image from "next/image";
import type { Project } from "@/content/projects";
import type { Locale } from "@/i18n/config";

export function clock(t: number) {
  const s = Math.floor(t);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** The film's scenes: each still, with the moment it happens, jumps there. */
export function Scenes({ project, locale, title }: { project: Project; locale: Locale; title: string }) {
  const times = project.video?.scenes ?? [];
  return (
    <div className="scenes">
      <h3 className="scenes__title">{title}</h3>
      <ol className="scenes__list">
        {project.gallery.slice(0, times.length).map((img, i) => (
          <li key={img.src}>
            <button type="button" className="scenes__btn" data-at={times[i]}>
              <Image src={img.src} alt="" width={120} height={213} quality={70} sizes="80px" />
              <span className="scenes__meta">
                <span className="latin">{String(i + 1).padStart(2, "0")}</span>
                <span className="latin">{clock(times[i])}</span>
              </span>
              <span className="sr-only">{img.alt[locale]}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
