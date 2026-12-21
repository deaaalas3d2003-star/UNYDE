"use client";

import { m, useReducedMotion } from "motion/react";
import Image from "next/image";
import { site, socialById } from "@/config/site";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { SocialIcon } from "../social-icon";
import { FadeIn, SplitText } from "../split-text";

/**
 * The home composition: PORTFOLIO set large behind the portrait, the
 * statement and links at the lower start corner, DEAA® at the lower end.
 * On wide screens it is one glass panel; on phones and tablets it becomes
 * two stacked panels (visual, then text).
 */
export function HomeHero({ dict, locale }: { dict: Dictionary; locale: Locale }) {
  const t = dict.home;
  const reduce = useReducedMotion() ?? false;
  const links = (["instagram", "email"] as const).map((id) => socialById(id)).filter((s) => !!s);

  return (
    <div className="home">
      <section className="home__visual" aria-labelledby="home-title">
        <p className="home__micro">
          <span className="latin" translate="no">
            DEAA®
          </span>{" "}
          — {t.micro}
        </p>
        <h1 id="home-title" className="home__title latin" translate="no">
          <SplitText text={t.title} by="letter" />
        </h1>
        <m.div
          className="home__portrait"
          initial={reduce ? false : { scale: 0.9 }}
          animate={{ scale: 1 }}
          transition={{ duration: 2, ease: [0.16, 1, 0.3, 1] }}
        >
          <Image
            src={site.portrait.src}
            alt={dict.a11y.portraitAlt}
            fill
            priority
            quality={80}
            sizes="(min-width: 1024px) 760px, (min-width: 810px) 640px, 100vw"
          />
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
                <FadeIn delay={1.4 + i * 0.15}>
                  <a
                    href={s.url}
                    className="chip"
                    {...(s.id === "email" ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                  >
                    <SocialIcon id={s.id} size={14} />
                    <span className="latin">{s.label}</span>
                    {s.id !== "email" && <span className="sr-only">({dict.a11y.opensNewTab})</span>}
                  </a>
                </FadeIn>
              </li>
            ))}
          </ul>
          <p className="home__location">
            <FadeIn delay={1.75}>{site.location[locale]}</FadeIn>
          </p>
        </div>
        <div className="home__brand">
          <p className="home__mark latin" translate="no">
            <SplitText text="DEAA" by="letter" delay={0.6} stagger={0.08} />
            <sup>
              <SplitText text="®" by="letter" delay={0.95} />
            </sup>
          </p>
          <p className="home__descriptor">
            <SplitText text={t.descriptor} delay={1.0} stagger={0.06} />
          </p>
        </div>
      </section>
    </div>
  );
}
