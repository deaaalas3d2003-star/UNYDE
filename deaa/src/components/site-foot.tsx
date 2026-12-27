import type { Dictionary } from "@/i18n";
import { SoundToggle } from "./sound-toggle";
import { ThemeToggle } from "./theme-toggle";

/** The foot of every page: the light / dark switch and the interface sounds. */
export function SiteFoot({ dict }: { dict: Dictionary }) {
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
      </div>
    </footer>
  );
}
