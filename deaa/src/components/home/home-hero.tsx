"use client";

import { m, useReducedMotion } from "motion/react";
import Image from "next/image";
import { site, socialById } from "@/config/site";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { fill } from "@/i18n";
import { ScrambleText } from "../scramble-text";
import { SocialIcon } from "../social-icon";
import { RollNum } from "../roll-num";
import { AgeCounter } from "./age-counter";
import { LocalClock } from "./local-clock";
import { Logo3D } from "./logo-3d";
import { FadeIn, SplitText } from "../split-text";

/**
 * The home composition: "I’m DEAA" set large behind the portrait, the
 * statement and links at the lower start corner, DEAA® at the lower end.
 * On wide screens it is one glass panel; on phones and tablets it becomes
 * two stacked panels (visual, then text).
 */
export function HomeHero({
  dict,
  locale,
}: {
  dict: Dictionary;
  locale: Locale;
}) {
  const t = dict.home;
  const reduce = useReducedMotion() ?? false;
  const links = (["instagram", "whatsapp", "email"] as const)
    .map((id) => socialById(id))
    .filter((s) => !!s);

  return (
    <div className="home" data-fx>
      <section className="home__visual" aria-labelledby="home-title">
        <p className="home__micro">
          <span className="latin" translate="no">
            DEAA®
          </span>{" "}
          — {t.micro}
        </p>
        <span className="home__index" aria-hidden="true">
          <span className="latin">
            <RollNum value={1} /> / 04
          </span>
        </span>
        <h1 id="home-title" className="home__title latin" translate="no">
          <SplitText text={t.title} by="letter" />
        </h1>
        <m.div
          className="home__portrait"
          initial={reduce ? false : { scale: 0.9 }}
          animate={{ scale: 1 }}
          transition={{ duration: 2, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="home__portrait-inner">
            <Image
              src={site.portrait.src}
              alt={dict.a11y.portraitAlt}
              fill
              priority
              quality={80}
              sizes="(min-width: 1024px) 760px, (min-width: 810px) 640px, 100vw"
            />
          </div>
        </m.div>
      </section>

      <section className="home__info" aria-label={dict.nav.about}>
        <div className="home__intro">
          <p className="home__statement">
            <SplitText text={t.statement} delay={0.5} />
          </p>
          <p className="home__lede">
            <SplitText text={t.intro} delay={0.9} stagger={0.04} />
          </p>
          <ul className="home__links">
            {links.map((s, i) => (
              <li key={s.id}>
                <FadeIn delay={1.4 + i * 0.12}>
                  <a
                    href={s.url}
                    className="chip"
                    data-magnet
                    data-cursor={dict.fx.open}
                    {...(s.id === "email"
                      ? {}
                      : { target: "_blank", rel: "noopener noreferrer" })}
                  >
                    <SocialIcon id={s.id} size={14} />
                    <ScrambleText text={s.label} className="latin" />
                    {s.id !== "email" && (
                      <span className="sr-only">({dict.a11y.opensNewTab})</span>
                    )}
                  </a>
                </FadeIn>
              </li>
            ))}
            <li>
              <FadeIn delay={1.4 + links.length * 0.12}>
                {/* A contact card the phone adds to its address book (src/app/deaa.vcf). */}
                <a
                  href="/deaa.vcf"
                  download="DEAA.vcf"
                  className="chip chip--save"
                  data-magnet
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <path
                      d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  {t.saveContact}
                </a>
              </FadeIn>
            </li>
          </ul>
          <p className="home__location">
            <FadeIn delay={2}>
              {site.location[locale]}
              <span className="home__sep" aria-hidden="true">
                ·
              </span>
              <LocalClock
                timeZone={site.timeZone}
                city={t.clock}
                label={t.clockLabel}
              />
            </FadeIn>
          </p>
        </div>
        <div className="home__brand">
          <Logo3D />
          <div className="home__brandrow">
            <AgeCounter
              age={site.age}
              label={t.age}
              srLabel={fill(t.ageLabel, { age: site.age })}
            />
            <span className="home__rule" aria-hidden="true" />
            <p className="home__mark home__mark--sheen latin" translate="no">
              <SplitText text="DEAA" by="letter" delay={0.6} stagger={0.08} />
              <sup>
                <SplitText text="®" by="letter" delay={0.95} />
              </sup>
            </p>
          </div>
          <p className="home__descriptor">
            <SplitText text={t.descriptor} delay={1.0} stagger={0.06} />
          </p>
          <span className="home__stats">
            <AgeCounter
              age={site.height}
              label={t.height}
              unit={t.cm}
              srLabel={fill(t.heightLabel, { v: site.height })}
            />
            <AgeCounter
              age={site.weight}
              label={t.weight}
              unit={t.kg}
              srLabel={fill(t.weightLabel, { v: site.weight })}
            />
          </span>
        </div>
      </section>
    </div>
  );
}
