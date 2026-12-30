import { Arrow } from "@/components/arrow";
import { PageHead } from "@/components/page-shell";
import { BusinessCard } from "@/components/business-card";
import { ScrambleText } from "@/components/scramble-text";
import { SocialIcon } from "@/components/social-icon";
import { activeSocials, hrefFor, site } from "@/config/site";
import { ShareSite } from "@/components/share-site";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { qrMatrix } from "@/lib/qr";
import { ContactForm } from "@/components/contact-form";
import { contactConfigured } from "@/lib/contact-server";

/**
 * The contact section: its own page at /contact, and one stretch of the
 * one-page home (with an id the bar links to, and an h2 title there).
 */
export function ContactSection({ lang, id }: { lang: Locale; id?: string }) {
  const level = id ? "h2" : "h1";
  const dict = getDictionary(lang);
  const t = dict.contact;
  const order = ["email", "instagram", "whatsapp", "snapchat", "linkedin", "telegram"] as const;
  const direct = order.map((id) => activeSocials.find((s) => s.id === id)).filter((s) => !!s);

  return (
    <div className="panel glass" data-fx id={id} data-section={id ? "" : undefined}>
      <div className="contact">
        <div>
          <PageHead level={level} title={t.title} intro={t.message} fit={false} />
          <a href={`mailto:${site.email}`} className="contact__email latin" data-cursor={dict.fx.open}>
            <ScrambleText text={site.email} />
          </a>
          <ul className="direct" aria-label={t.direct}>
            {direct.map((s) => (
              <li key={s.id}>
                <a
                  href={hrefFor(s, lang)}
                  data-cursor={dict.fx.open}
                  {...(s.id === "email" ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                >
                  <SocialIcon id={s.id} size={18} />
                  <span className="direct__label">{t.actions[s.id]}</span>
                  <ScrambleText text={s.handle ?? s.label} className="direct__handle latin" />
                  <Arrow diagonal size={16} className="flip-rtl" />
                  {s.id !== "email" && <span className="sr-only">({dict.a11y.opensNewTab})</span>}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="contact__card">
          <BusinessCard t={t.card} qr={qrMatrix(site.qrUrl)} cursor={dict.fx.flip} />
        </div>
      </div>
      {/* The message form shows only once it can really send (RESEND_API_KEY
          set in Vercel, then a redeploy); without the key it is not on the page. */}
      {contactConfigured() && (
        <div className="block cform">
          <h3 className="cform__title">{t.form.title}</h3>
          <ContactForm t={t.form} configured />
        </div>
      )}
      {/* The last thing on the page: the CV, in the page's language (made by scripts/cv.mjs). */}
      <div className="block block--cta cvdl">
        <a href={t.cv.file} download className="btn btn--solid" data-cursor={dict.fx.open}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14" />
          </svg>
          {t.cv.label}
        </a>
        <span className="cvdl__note">{t.cv.note}</span>
        <ShareSite t={t.share} />
      </div>
    </div>
  );
}
