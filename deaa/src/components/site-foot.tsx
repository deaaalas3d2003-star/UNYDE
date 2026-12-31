import type { Dictionary } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { FootLang } from "./foot-lang";
import { SoundToggle } from "./sound-toggle";
import { ThemeToggle } from "./theme-toggle";

/** The foot of every page: the light / dark switch, the interface sounds and the language. */
export function SiteFoot({ dict, locale }: { dict: Dictionary; locale: Locale }) {
  return (
    <footer className="sitefoot">
      <div className="sitefoot__tools">
        <ThemeToggle
          toLight={dict.a11y.toLight}
          toDark={dict.a11y.toDark}
          text={dict.foot.theme}
          className="navlang navtheme sitefoot__btn"
        />
        <SoundToggle label={dict.a11y.sounds} text={dict.foot.sounds} className="navlang navsound sitefoot__btn" />
        <FootLang locale={locale} text={dict.foot.lang} title={dict.a11y.switchTo} />
      </div>
    </footer>
  );
}
