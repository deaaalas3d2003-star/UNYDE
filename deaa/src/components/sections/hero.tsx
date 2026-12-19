import { activeSocials } from "@/config/site";
import type { Dictionary } from "@/i18n";
import { HeroMedia } from "../hero-media";
import { Magnetic } from "../magnetic";
import { SocialIcon } from "../social-icon";
import { Arrow } from "../arrow";

export function Hero({ dict }: { dict: Dictionary }) {
  const t = dict.hero;
  const letters = ["D", "E", "A", "A"];
  const quick = activeSocials.filter((s) => ["instagram", "whatsapp", "snapchat", "email"].includes(s.id));

  return (
    <section id="home" className="hero" aria-labelledby="hero-title">
      <HeroMedia alt={dict.a11y.portraitAlt} />
      <div className="hero__glow" aria-hidden="true" />

      <div className="hero__meta" aria-hidden="true">
        <span>({t.index})</span>
        <span className="mono latin">©{new Date().getFullYear()}</span>
      </div>

      <div className="hero__content container">
        <div className="hero__text">
          <h1 id="hero-title">
            <span className="hero__hello" style={{ display: "block" }}>
              {t.hello}
            </span>
            <span className="wordmark hero__title" translate="no">
              <span className="sr-only">DEAA®</span>
              {letters.map((l, i) => (
                <span key={i} className="rise" aria-hidden="true">
                  <span style={{ ["--i" as string]: i }}>{l}</span>
                </span>
              ))}
              <span className="rise wordmark__reg" aria-hidden="true">
                <span style={{ ["--i" as string]: 4 }}>®</span>
              </span>
            </span>
          </h1>
          <p className="hero__statement">{t.statement}</p>
          <p className="hero__intro">{t.intro}</p>

          <ul className="hero__quick" aria-label={dict.a11y.quickConnect}>
            {quick.map((s) => (
              <li key={s.id}>
                <a
                  href={s.url}
                  className="quick"
                  {...(s.id === "email" ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                  aria-label={
                    s.id === "email"
                      ? `${dict.connect.actions.email}: ${s.handle}`
                      : `${dict.connect.actions[s.id]} (${dict.a11y.opensNewTab})`
                  }
                >
                  <span className="roll">
                    <SocialIcon id={s.id} />
                    <SocialIcon id={s.id} />
                  </span>
                </a>
              </li>
            ))}
          </ul>

          <div className="hero__ctas">
            <Magnetic>
              <a href="#work" className="btn btn--primary">
                {t.explore}
                <Arrow className="btn__arrow" />
              </a>
            </Magnetic>
            <Magnetic>
              <a href="#about" className="btn btn--ghost">
                {t.about}
              </a>
            </Magnetic>
            <Magnetic>
              <a href="#connect" className="btn btn--ghost">
                {t.connect}
              </a>
            </Magnetic>
          </div>

          <a href="#about" className="hero__mobile-scroll" aria-label={`${t.scroll}: ${dict.nav.about}`}>
            <span className="scroll-line" aria-hidden="true" />
            {t.scroll}
          </a>
        </div>
      </div>

      <a href="#about" className="hero__scroll" aria-label={`${t.scroll}: ${dict.nav.about}`}>
        <span className="scroll-line" aria-hidden="true" />
        {t.scroll}
      </a>
    </section>
  );
}
