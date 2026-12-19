import Image from "next/image";
import type { Dictionary } from "@/i18n";
import { Parallax } from "../parallax";
import { ImageReveal, Reveal } from "../reveal";
import { SectionHead } from "../section-head";
import { WordReveal } from "../word-reveal";

export function About({ dict }: { dict: Dictionary }) {
  const t = dict.about;
  const [first, ...rest] = t.paragraphs;
  return (
    <section id="about" className="section" aria-labelledby="about-title">
      <div className="container">
        <SectionHead label={t.label} index="(01)" />
        <Reveal>
          <h2 id="about-title" className="display about__title">
            {t.title}
          </h2>
        </Reveal>

        <div className="about__grid">
          <Parallax className="about__figure" amount={6}>
            <ImageReveal className="about__clip">
              <Image
                src="/images/deaa-detail.jpg"
                alt={dict.a11y.portraitDetailAlt}
                fill
                quality={80}
                sizes="(min-width: 960px) 36vw, 90vw"
              />
            </ImageReveal>
          </Parallax>

          <div>
            <Reveal>
              <p className="about__greeting">{t.greeting}</p>
            </Reveal>
            <WordReveal text={first} className="lead about__lead" />
            <div className="about__more">
              {rest.map((p, i) => (
                <Reveal key={i} delay={i * 0.08}>
                  <p>{p}</p>
                </Reveal>
              ))}
            </div>
            <ul className="values">
              {t.words.map((w, i) => (
                <Reveal as="li" key={w} delay={i * 0.06}>
                  <span className="mono latin">0{i + 1}</span>
                  <span>{w}</span>
                </Reveal>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
