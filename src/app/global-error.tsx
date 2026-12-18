"use client";
/* Last-resort boundary (root layout failed): no i18n provider is available here, so it is bilingual. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="ar" dir="rtl">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100dvh", margin: 0, background: "#f7f8fb", color: "#101b36" }}>
        <div style={{ textAlign: "center", maxWidth: 360, padding: 16 }}>
          <h1 style={{ fontSize: 20 }}>حدث خطأ ما</h1>
          <p lang="en" dir="ltr" style={{ color: "#5b6478" }}>Something went wrong.</p>
          <button onClick={reset} style={{ marginTop: 12, padding: "8px 16px", borderRadius: 8, border: 0, background: "#5546e8", color: "#fff" }}>
            حاول مجدداً · Try again
          </button>
        </div>
      </body>
    </html>
  );
}
