import { activeSocials } from "@/config/site";
import type { Dictionary } from "@/i18n";
import { BackToTop } from "../back-to-top";
import { FooterMark } from "../footer-mark";
import { Reveal } from "../reveal";
import { SocialIcon } from "../social-icon";

export function Footer({ dict, base }: { dict: Dictionary; base: string }) {
  const t = dict.footer;
  const nav = [
    { href: `${base}#home`, label: dict.nav.home },
    { href: `${base}#about`, label: dict.nav.about },
    { href: `${base}#work`, label: dict.nav.portfolio },
    { href: `${base}#contact`, label: dict.nav.contact },
  ];
  return (
    <footer className="footer">
      <div className="container">
        <div className="divider" aria-hidden="true" />
        <Reveal className="footer__head">
          <p className="footer__statement">{t.statement}</p>
          <div className="footer__cols">
            <nav aria-label={t.navigation}>
              <h2>{t.navigation}</h2>
              <ul>
                {nav.map((n) => (
                  <li key={n.href}>
                    <a href={n.href}>{n.label}</a>
                  </li>
                ))}
              </ul>
            </nav>
            <div>
              <h2>{t.social}</h2>
              <ul>
                {activeSocials.map((s) => (
                  <li key={s.id}>
                    <a
                      href={s.url}
                      {...(s.id === "email" ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                    >
                      <SocialIcon id={s.id} size={16} />
                      <span className="latin">{s.label}</span>
                      {s.id !== "email" && <span className="sr-only">({dict.a11y.opensNewTab})</span>}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <BackToTop label={t.top} />
          </div>
        </Reveal>
        <FooterMark />
        <div className="footer__bottom">
          <span>
            <span className="latin">© {new Date().getFullYear()} DEAA®</span> · {t.rights}
          </span>
          <span className="latin">Creative Mind. Digital Vision. Endless Possibilities.</span>
        </div>
      </div>
    </footer>
  );
}
