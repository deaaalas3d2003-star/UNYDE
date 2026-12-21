import { notFound } from "next/navigation";
import { Arrow } from "@/components/arrow";
import { ConnectTools } from "@/components/connect-tools";
import { ContactForm } from "@/components/contact-form";
import { PageHead, PageShell } from "@/components/page-shell";
import { Reveal } from "@/components/reveal";
import { SocialIcon } from "@/components/social-icon";
import { activeSocials, site } from "@/config/site";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { contactConfigured } from "@/lib/contact-server";
import { buildMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang);
  return buildMetadata(lang, "/contact", { title: t.meta.contact, description: t.contact.message });
}

export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const t = dict.contact;
  const order = ["email", "instagram", "whatsapp", "snapchat", "linkedin", "telegram"] as const;
  const direct = order.map((id) => activeSocials.find((s) => s.id === id)).filter((s) => !!s);

  return (
    <PageShell locale={lang} dict={dict}>
      <div className="panel glass">
        <div className="contact">
          <div>
            <PageHead eyebrow={t.eyebrow} title={t.title} intro={t.message} />
            <a href={`mailto:${site.email}`} className="contact__email latin">
              {site.email}
            </a>
            <ConnectTools t={t} />
            <ul className="direct" aria-label={t.direct}>
              {direct.map((s) => (
                <li key={s.id}>
                  <a
                    href={s.url}
                    {...(s.id === "email" ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                  >
                    <SocialIcon id={s.id} size={18} />
                    <span className="direct__label">{t.actions[s.id]}</span>
                    <span className="direct__handle latin">{s.handle ?? s.label}</span>
                    <Arrow diagonal size={16} className="flip-rtl" />
                    {s.id !== "email" && <span className="sr-only">({dict.a11y.opensNewTab})</span>}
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
    </PageShell>
  );
}
