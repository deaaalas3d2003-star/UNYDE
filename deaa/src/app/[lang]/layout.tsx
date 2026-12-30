import type { Viewport } from "next";
import { notFound } from "next/navigation";
import { Analytics } from "@vercel/analytics/next";
import { Backdrop } from "@/components/backdrop";
import { DeaaMark } from "@/components/deaa-mark";
import { MotionProvider } from "@/components/motion-provider";
import { EasterEgg } from "@/components/easter-egg";
import { Feel } from "@/components/feel";
import { PageFx } from "@/components/page-fx";
import { Instant } from "@/components/instant";
import { Lines } from "@/components/lines";
import { PathLift } from "@/components/path-lift";
import { PerfBudget } from "@/components/perf-budget";
import { PointerFx } from "@/components/pointer-fx";
import { SmoothScroll } from "@/components/smooth-scroll";
import { TouchFx } from "@/components/touch-fx";
import { SiteFoot } from "@/components/site-foot";
import { SiteNav } from "@/components/site-nav";
import { Toaster } from "@/components/toaster";
import { dirOf, isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { arabic, arabicDisplay, display, inter } from "@/lib/fonts";
import { buildMetadata, personJsonLd } from "@/lib/metadata";
import "../globals.css";

export const dynamicParams = false;

/**
 * Runs before the first paint: applies the saved theme (no flash of the
 * wrong one) and marks whether the short DEAA intro was already shown in
 * this browser session (it plays once per session).
 */
const BOOT = `try{var d=document.documentElement,t=localStorage.getItem("deaa-theme");if(t==="light"||t==="dark")d.dataset.theme=t;if(t==="light"){var m=document.querySelector('meta[name="theme-color"]');m&&m.setAttribute("content","#e9e9e9")}var l=sessionStorage.getItem("deaa-lite"),u=navigator.userAgent;if(!l&&/iPhone|iPad|iPod/.test(u)&&/Instagram|FBAN|FBAV|FB_IAB|Snapchat|TikTok|musical_ly|BytedanceWebview|Line\\//.test(u))l="in-app";if(l)d.dataset.lite=l;if(localStorage.getItem("deaa-sound")==="on")d.dataset.uisound="";if(sessionStorage.getItem("deaa-intro")||localStorage.getItem("deaa-intro"))d.dataset.intro="seen";else{sessionStorage.setItem("deaa-intro","1");localStorage.setItem("deaa-intro","1")}}catch(e){}`;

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
    <html
      lang={lang}
      dir={dirOf(lang)}
      className={`${inter.variable} ${arabic.variable} ${arabicDisplay.variable} ${display.variable}`}
      // The boot script sets data-theme and data-intro before React hydrates.
      suppressHydrationWarning
    >
      <body>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
        <div className="intro" aria-hidden="true">
          <span className="intro__mark">
            <DeaaMark />
          </span>
          <span className="intro__line" />
        </div>
        <a href="#main" className="skip-link">
          {dict.a11y.skip}
        </a>
        <Backdrop />
        <MotionProvider>
          {children}
          <SiteFoot dict={dict} locale={lang} />
          <SiteNav locale={lang} dict={dict} />
          <Toaster />
        </MotionProvider>
        <div className="vignette" aria-hidden="true" />
        <div className="grain" aria-hidden="true" />
        <div className="scrollline" aria-hidden="true" />
        <PointerFx />
        <SmoothScroll />
        <Lines />
        <PathLift />
        <PerfBudget />
        <TouchFx />
        <Feel />
        <Instant />
        <PageFx />
        <EasterEgg message={dict.fx.egg} />
        {/* Visit counts (no cookies), on Vercel only. Web Analytics is switched
            on in the project (30 Dec 2026); ANALYTICS=off in Vercel turns it off. */}
        {process.env.VERCEL === "1" && process.env.ANALYTICS !== "off" && <Analytics />}
        <script
          type="application/ld+json"
          // Static, trusted data from src/config/site.ts.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd()).replace(/</g, "\\u003c") }}
        />
      </body>
    </html>
  );
}
