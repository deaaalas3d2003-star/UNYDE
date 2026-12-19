import { socialById } from "@/config/site";
import type { Dictionary } from "@/i18n";
import { contactConfigured } from "@/lib/contact-server";
import { Arrow } from "../arrow";
import { ContactForm } from "../contact-form";
import { Reveal } from "../reveal";
import { SectionHead } from "../section-head";
import { SocialIcon } from "../social-icon";

export function Contact({ dict }: { dict: Dictionary }) {
  const t = dict.contact;
  const direct = (["email", "whatsapp", "instagram"] as const)
    .map((id) => socialById(id))
    .filter((s) => !!s);

  return (
    <section id="contact" className="section" aria-labelledby="contact-title">
      <div className="container">
        <SectionHead label={t.label} index="(05)" />
        <div className="contact__grid">
          <Reveal>
            <h2 id="contact-title" className="h2">
              {t.title}
            </h2>
            <p className="contact__message">{t.message}</p>
            <ul className="direct" aria-label={t.direct}>
              {direct.map((s) => (
                <li key={s.id}>
                  <a
                    href={s.url}
                    {...(s.id === "email" ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                  >
                    <SocialIcon id={s.id} size={20} />
                    <span className="latin">{s.label}</span>
                    <small className="latin">{s.handle}</small>
                    <Arrow diagonal size={16} className="flip-rtl" />
                    {s.id !== "email" && <span className="sr-only">({dict.a11y.opensNewTab})</span>}
                  </a>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.1}>
            <ContactForm t={t.form} configured={contactConfigured()} />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
