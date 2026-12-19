import { journey, journeyOrder } from "@/content/journey";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { Reveal } from "../reveal";
import { SectionHead } from "../section-head";

/** Shows only groups that have verified entries; hidden while all are empty. */
export function Journey({ dict, locale }: { dict: Dictionary; locale: Locale }) {
  const groups = journeyOrder
    .map((g) => ({ id: g, entries: journey.filter((e) => e.group === g) }))
    .filter((g) => g.entries.length > 0);
  if (groups.length === 0) return null;

  return (
    <section id="journey" className="section section--tight" aria-labelledby="journey-title">
      <div className="container">
        <SectionHead label={dict.journey.label} />
        <Reveal>
          <h2 id="journey-title" className="h2" style={{ marginBottom: "clamp(40px, 5vw, 72px)" }}>
            {dict.journey.title}
          </h2>
        </Reveal>
        <div className="journey">
          {groups.map((g) => (
            <div key={g.id} className="journey__group">
              <h3>{dict.journey.groups[g.id]}</h3>
              <ol>
                {g.entries.map((e, i) => (
                  <Reveal as="li" key={i} className="journey__entry">
                    <span className="mono latin muted">{e.period}</span>
                    <div>
                      <h4>{e.title[locale]}</h4>
                      {e.place && <p className="muted">{e.place[locale]}</p>}
                    </div>
                    {e.description && <p className="muted">{e.description[locale]}</p>}
                  </Reveal>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
