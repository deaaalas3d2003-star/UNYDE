import Image from "next/image";
import { site } from "@/config/site";

/** Fixed metallic background behind every page, with a scrim that keeps white text readable. */
export function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <Image
        src={site.background.src}
        alt=""
        fill
        priority
        quality={70}
        sizes="100vw"
        className="backdrop__img"
      />
      <div className="backdrop__scrim" />
      {/* Soft waves of the colour of the work on screen, drifting slowly (globals.css). */}
      <div className="waves">
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}
