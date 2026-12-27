import { Arrow } from "@/components/arrow";
import { ConnectTools } from "@/components/connect-tools";
import { ContactForm } from "@/components/contact-form";
import { PageHead } from "@/components/page-shell";
import { BusinessCard } from "@/components/business-card";
import { Reveal } from "@/components/reveal";
import { ScrambleText } from "@/components/scramble-text";
import { SocialIcon } from "@/components/social-icon";
import { activeSocials, site } from "@/config/site";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { contactConfigured } from "@/lib/contact-server";
import { qrMatrix } from "@/lib/qr";

/**
 * The contact section: its own page at /contact, and one stretch of the
 * one-page home (with an id the bar links to, and an h2 title there).
 */
export function ContactSection({ lang, id }: { lang: Locale; id?: string }) {
  const level = id ? "h2" : "h1";
  const dict = getDictionary(lang);
  const t = dict.contact;
  const order = [
    "email",
    "instagram",
    "whatsapp",
    "snapchat",
    "linkedin",
    "telegram",
  ] as const;
  const direct = order
    .map((id) => activeSocials.find((s) => s.id === id))
    .filter((s) => !!s);

  return (
    <div
      className="panel glass"
      data-fx
      id={id}
      data-section={id ? "" : undefined}
    >
      <div className="contact">
        <div>
          <PageHead
            level={level}
            eyebrow={t.eyebrow}
            title={t.title}
            intro={t.message}
            index={4}
            fit={false}
          />
          <a
            href={`mailto:${site.email}`}
            className="contact__email latin"
            data-cursor={dict.fx.open}
          >
            <ScrambleText text={site.email} />
          </a>
          <ConnectTools t={t} />
          <div className="contact__card">
            <BusinessCard
              t={t.card}
              qr={qrMatrix(site.qrUrl)}
              cursor={dict.fx.flip}
            />
          </div>
          <ul className="direct" aria-label={t.direct}>
            {direct.map((s) => (
              <li key={s.id}>
                <a
                  href={s.url}
                  data-cursor={dict.fx.open}
                  {...(s.id === "email"
                    ? {}
                    : { target: "_blank", rel: "noopener noreferrer" })}
                >
                  <SocialIcon id={s.id} size={18} />
                  <span className="direct__label">{t.actions[s.id]}</span>
                  <ScrambleText
                    text={s.handle ?? s.label}
                    className="direct__handle latin"
                  />
                  <Arrow diagonal size={16} className="flip-rtl" />
                  {s.id !== "email" && (
                    <span className="sr-only">({dict.a11y.opensNewTab})</span>
                  )}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <Reveal className="contact__form">
          <h2 className="contact__formtitle">{t.writeTitle}</h2>
          <ContactForm t={t.form} configured={contactConfigured()} />
        </Reveal>
      </div>
    </div>
  );
}
