import type { Dictionary } from "@/i18n";
import { Reveal } from "../reveal";
import { SectionHead } from "../section-head";

export function Interests({ dict }: { dict: Dictionary }) {
  const t = dict.interests;
  const total = t.groups.length;
  return (
    <section id="interests" className="section section--tight" aria-labelledby="interests-title">
      <div className="container">
        <SectionHead label={t.label} index="(02)" />
        <Reveal>
          <h2 id="interests-title" className="h2" style={{ marginBottom: "clamp(40px, 6vw, 80px)" }}>
            {t.title}
          </h2>
        </Reveal>
        <ol className="stack">
          {t.groups.map((g, i) => (
            <li key={g.title} className="card" style={{ ["--i" as string]: i }}>
              <div className="card__top">
                <span className="card__num mono latin" aria-hidden="true">
                  0{i + 1}
                </span>
                <span className="dots" aria-hidden="true">
                  {Array.from({ length: total }, (_, d) => (
                    <span key={d} data-on={d <= i} />
                  ))}
                </span>
              </div>
              <div className="card__body">
                <h3 className="card__title">{g.title}</h3>
                <ul className="chips">
                  {g.items.map((item) => (
                    <li key={item} className="chip">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
