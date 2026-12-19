"use client";

export function BackToTop({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="btn btn--ghost footer__top"
      onClick={() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
        document.querySelector<HTMLElement>(".brand-link")?.focus({ preventScroll: true });
      }}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M12 20V4m-6 6 6-6 6 6" />
      </svg>
      {label}
    </button>
  );
}
