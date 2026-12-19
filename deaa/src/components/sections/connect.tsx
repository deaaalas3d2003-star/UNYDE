import { activeSocials } from "@/config/site";
import type { Dictionary } from "@/i18n";
import { Arrow } from "../arrow";
import { ConnectTools } from "../connect-tools";
import { Reveal } from "../reveal";
import { SectionHead } from "../section-head";
import { SocialIcon } from "../social-icon";

export function Connect({ dict }: { dict: Dictionary }) {
  const t = dict.connect;
  return (
    <section id="connect" className="connect section" aria-labelledby="connect-title">
      <div className="container">
        <SectionHead label={t.label} index="(04)" light />
        <div className="connect__grid">
          <Reveal className="connect__intro">
            <h2 id="connect-title" className="display">
              {t.title}
            </h2>
            <p className="connect__sub">{t.subtitle}</p>
          </Reveal>

          <ul className="connect__list">
            {activeSocials.map((s, i) => {
              const external = s.id !== "email";
              return (
                <Reveal as="li" key={s.id} delay={i * 0.06}>
                  <a
                    href={s.url}
                    className="connect__row"
                    data-social={s.id}
                    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  >
                    <span className="connect__icon">
                      <span className="roll">
                        <SocialIcon id={s.id} size={24} />
                        <SocialIcon id={s.id} size={24} />
                      </span>
                    </span>
                    <span>
                      <span className="connect__name latin" style={{ display: "block" }}>
                        {s.label}
                      </span>
                      <span className="connect__handle">
                        {s.handle ? <span className="latin">{s.handle}</span> : t.actions[s.id]}
                      </span>
                    </span>
                    <span className="connect__go" aria-hidden="true">
                      <Arrow />
                    </span>
                    <span className="sr-only">
                      {" "}
                      {t.actions[s.id]}
                      {external ? ` (${dict.a11y.opensNewTab})` : ""}
                    </span>
                  </a>
                </Reveal>
              );
            })}
          </ul>
          <div className="connect__tools-wrap">
            <ConnectTools t={t} shareTitle={dict.meta.title} />
          </div>
        </div>
      </div>
    </section>
  );
}
