import type { Viewport } from "next";
import { notFound } from "next/navigation";
import { Analytics } from "@vercel/analytics/next";
import { Backdrop } from "@/components/backdrop";
import { MotionProvider } from "@/components/motion-provider";
import { PointerFx } from "@/components/pointer-fx";
import { SiteNav } from "@/components/site-nav";
import { Toaster } from "@/components/toaster";
import { dirOf, isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { arabic, display, inter } from "@/lib/fonts";
import { buildMetadata, personJsonLd } from "@/lib/metadata";
import "../globals.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return buildMetadata(lang);
}

export const viewport: Viewport = {
  themeColor: "#080808",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);

  return (
    <html lang={lang} dir={dirOf(lang)} className={`${inter.variable} ${arabic.variable} ${display.variable}`}>
      <body>
        <a href="#main" className="skip-link">
          {dict.a11y.skip}
        </a>
        <Backdrop />
        <MotionProvider>
          {children}
          <SiteNav locale={lang} dict={dict} />
          <Toaster />
        </MotionProvider>
        <div className="grain" aria-hidden="true" />
        <PointerFx />
        {/* Visit counts (no cookies). Only on Vercel, where the endpoint exists. */}
        {process.env.VERCEL === "1" && <Analytics />}
        <script
          type="application/ld+json"
          // Static, trusted data from src/config/site.ts.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd()).replace(/</g, "\\u003c") }}
        />
      </body>
    </html>
  );
}
