import { notFound } from "next/navigation";
import { Dock } from "@/components/dock";
import { Nav } from "@/components/nav";
import { About } from "@/components/sections/about";
import { Connect } from "@/components/sections/connect";
import { Contact } from "@/components/sections/contact";
import { Footer } from "@/components/sections/footer";
import { GallerySection } from "@/components/sections/gallery-section";
import { Hero } from "@/components/sections/hero";
import { Interests } from "@/components/sections/interests";
import { Journey } from "@/components/sections/journey";
import { Work } from "@/components/sections/work";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const other = lang === "en" ? "ar" : "en";

  return (
    <>
      <Nav locale={lang} dict={dict} base="" alternateHref={`/${other}`} />
      <main id="main" tabIndex={-1} style={{ outline: "none" }}>
        <Hero dict={dict} />
        <About dict={dict} />
        <Interests dict={dict} />
        <Work dict={dict} locale={lang} />
        <GallerySection dict={dict} locale={lang} />
        <Journey dict={dict} locale={lang} />
        <Connect dict={dict} />
        <Contact dict={dict} />
      </main>
      <Footer dict={dict} base="" />
      <Dock dict={dict} base="" />
    </>
  );
}
