import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { Backdrop } from "./backdrop";
import { SiteNav } from "./site-nav";

/** Every page: the metallic background, the content, and the floating navigation. */
export function PageShell({
  locale,
  dict,
  children,
  variant = "page",
}: {
  locale: Locale;
  dict: Dictionary;
  children: React.ReactNode;
  variant?: "home" | "page";
}) {
  return (
    <>
      <Backdrop />
      <main id="main" tabIndex={-1} className={`shell shell--${variant}`}>
        {children}
      </main>
      <SiteNav locale={locale} dict={dict} />
    </>
  );
}

/** Page header inside the glass panel of an inner page. */
export function PageHead({
  eyebrow,
  title,
  intro,
  id,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  id?: string;
}) {
  return (
    <header className="phead">
      <p className="eyebrow">
        <span className="eyebrow__dot" aria-hidden="true" />
        {eyebrow}
      </p>
      <h1 id={id} className="phead__title">
        {title}
      </h1>
      {intro && <p className="phead__intro">{intro}</p>}
    </header>
  );
}
