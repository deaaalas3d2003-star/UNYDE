import { ViewTransition } from "react";
import { SplitText } from "./split-text";

/**
 * The content of a page. The background and the navigation live in the
 * layout, so they stay still while the content cross-fades between pages
 * (a view transition: blur and lift out, then in).
 */
export function PageShell({
  children,
  variant = "page",
}: {
  children: React.ReactNode;
  variant?: "home" | "page";
}) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      <main id="main" tabIndex={-1} className={`shell shell--${variant}`}>
        {children}
        {variant === "page" && (
          // Signs off every inner page: fills in as it scrolls into view.
          <div className="bigmark" aria-hidden="true">
            <span className="bigmark__text latin" translate="no">
              DEAA<sup>®</sup>
            </span>
          </div>
        )}
      </main>
    </ViewTransition>
  );
}

/** Page header inside the glass panel of an inner page. */
export function PageHead({
  title,
  intro,
  id,
  fit = true,
  level = "h1",
}: {
  title: string;
  intro?: string;
  id?: string;
  /** On phones the title grows until its longest word fills the line (src/lib/fit.ts). */
  fit?: boolean;
  /** h2 when the page is a section of the one-page home. */
  level?: "h1" | "h2";
}) {
  const Title = level;
  return (
    <header className="phead">
      <Title id={id} className="phead__title" data-fit={fit ? "" : undefined}>
        <SplitText
          text={title}
          by="letter"
          stagger={0.035}
          duration={1}
          delay={0.1}
        />
      </Title>
      {intro && <p className="phead__intro">{intro}</p>}
    </header>
  );
}
