// End-to-end checks against a running build (npm run build && npm start).
//   BASE_URL=http://localhost:3000 npm run test:e2e
// Uses the Playwright library and Chromium available on the machine.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");
const jsQR = require("jsqr");
const QRCode = require("qrcode");
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");

const EXPECTED = {
  instagram: "https://www.instagram.com/deaa.alasad/",
  whatsapp: "https://wa.me/962781205234",
  snapchat: "https://snapchat.com/t/Y1d0RjZg",
  email: "mailto:deaa.alasad.nft@gmail.com",
};
/** Where the card's QR code points (site.qrUrl): for now the public preview. */
const QR_URL = "https://deaaalasad.vercel.app";
const PAGES = ["", "/work", "/about", "/contact"];
const PROJECTS = ["supra", "mustang", "amg", "zoo", "horns", "masked", "overthinking", "rwb", "red-eyes", "cage", "two-heads"];
// Text from the reference template that must never appear on this site.
const FORBIDDEN = [/margot/i, /quinn/i, /new york/i, /twitter/i, /\bx\.com\b/i, /FTC Studio/i];

let passed = 0;
const failures = [];
// Browser contexts still open when a test ends (a failed one never reaches its close).
const open = new Set();
async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failures.push(name);
    console.log(`  ✗ ${name}\n    ${String(err?.message || err).split("\n").join("\n    ")}`);
  }
  // Close what a failed test left behind, so a film it left playing cannot slow the next tests.
  for (const ctx of open) await ctx.close().catch(() => {});
  open.clear();
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const browser = await chromium.launch();

async function page(opts = {}) {
  const ctx = await browser.newContext(opts);
  open.add(ctx);
  // Headless Chromium draws in software here and would trip the performance
  // budget (src/lib/perf.ts) into lite mode; the tests check the full site.
  await ctx.addInitScript(() => localStorage.setItem("deaa-perf", "full"));
  const p = await ctx.newPage();
  p.errors = [];
  p.on("console", (m) => m.type() === "error" && p.errors.push(m.text()));
  p.on("pageerror", (e) => p.errors.push(String(e)));
  return { ctx, p };
}

async function scrollThrough(p) {
  const h = await p.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < h; y += 400) {
    await p.evaluate((y) => window.scrollTo(0, y), y);
    await p.waitForTimeout(60);
  }
  await p.waitForTimeout(500);
}

console.log(`\nDEAA QA against ${BASE}\n`);

// ---------------------------------------------------------------- routing
console.log("Routing & SEO");
await test("QR landing / answers 200 with the home composition, English by default", async () => {
  const res = await fetch(`${BASE}/`, { headers: { "accept-language": "en-US" } });
  const html = await res.text();
  assert(res.status === 200, `status ${res.status}`);
  assert(html.includes('lang="en"') && html.includes('dir="ltr"'), "not English/LTR");
  assert(html.includes("I’m DEAA") && html.includes("3D Artist. Graphic Designer. Always Learning."), "home text missing from server HTML");
});
await test("/ opens in English even for an Arabic browser (rewrite, no redirect hop)", async () => {
  const res = await fetch(`${BASE}/`, { headers: { "accept-language": "ar-JO,ar;q=0.9" }, redirect: "manual" });
  const html = await res.text();
  assert(res.status === 200, `status ${res.status}`);
  assert(html.includes('lang="en"') && !html.includes('dir="rtl"'), "not English");
});
await test("saved language cookie wins over the browser language", async () => {
  const res = await fetch(`${BASE}/`, { headers: { "accept-language": "en", cookie: "deaa-lang=ar" } });
  assert((await res.text()).includes('lang="ar"'), "cookie ignored");
});
await test("every page answers 200 in both languages, with its own title", async () => {
  const titles = { "": "Deaa Alasad (DEAA) | 3D Artist", "/work": "Work — Deaa Alasad", "/about": "About — Deaa Alasad", "/contact": "Contact — Deaa Alasad" };
  for (const lang of ["en", "ar"]) {
    for (const path of PAGES) {
      const res = await fetch(`${BASE}/${lang}${path}`);
      assert(res.status === 200, `/${lang}${path} → ${res.status}`);
      const html = await res.text();
      if (lang === "en") assert(html.includes(`<title>${titles[path]}`), `/${lang}${path} title`);
      assert(/rel="canonical" href="[^"]+\/(en|ar)[^"]*"/.test(html), `/${lang}${path} canonical`);
      // Share-preview meta tags (twitter:card) are a standard, not a link to an account.
      const visible = html.replace(/twitter:(card|title|description|image)/g, "");
      for (const re of FORBIDDEN) assert(!re.test(visible), `/${lang}${path} contains ${re}`);
    }
  }
});
await test("unknown pages return a localized 404", async () => {
  for (const [path, text] of [["/en/missing", "This page does not exist."], ["/ar/missing", "هذه الصفحة غير موجودة."], ["/missing", "This page does not exist."]]) {
    const res = await fetch(`${BASE}${path}`, { headers: { "accept-language": "en" } });
    assert(res.status === 404, `${path} status ${res.status}`);
    assert((await res.text()).includes(text), `${path} not localized`);
  }
});
await test("metadata: description, hreflang, Open Graph, JSON-LD; the full name in titles and Person data", async () => {
  const html = await (await fetch(`${BASE}/en`)).text();
  assert(html.includes("Deaa Alasad (DEAA), 23, from Jordan: 3D artist and graphic designer"), "description");
  // Search engines get the full name, in both scripts.
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
  assert(ld.name === "Deaa Alasad" && ld.alternateName.includes("DEAA") && ld.alternateName.includes("ضياء الأسعد"), `Person: ${ld.name} / ${ld.alternateName}`);
  assert(/<title>Deaa Alasad \(DEAA\)/.test(html), "title without the full name");
  const ar = await (await fetch(`${BASE}/ar`)).text();
  assert(/<title>ضياء الأسعد \(DEAA\)/.test(ar), "Arabic title without the full name");
  assert(html.includes('hrefLang="ar"') || html.includes('hreflang="ar"'), "hreflang");
  assert(html.includes('property="og:image"') && html.includes("og-image.jpg"), "og:image");
  assert(html.includes('"@type":"Person"'), "JSON-LD");
  const root = await (await fetch(`${BASE}/`)).text();
  assert(root.includes('name="google-site-verification" content="20uYgqOu-EQIeVr-uUt4IVb1qA7OYO8rmh4XvULoWTw"'), "Google verification tag missing on /");
});
await test("sitemap lists all pages and projects; robots, manifest, icons and OG image are served; no contact card file", async () => {
  const sm = await (await fetch(`${BASE}/sitemap.xml`)).text();
  for (const path of PAGES) assert(sm.includes(`/en${path}</loc>`), `sitemap misses /en${path}`);
  for (const path of ["/robots.txt", "/manifest.webmanifest", "/favicon.ico", "/og-image.jpg", "/icon-512.png", "/assets/background/metallic.jpg", "/assets/portrait/deaa-cutout.png"]) {
    const res = await fetch(`${BASE}${path}`);
    assert(res.status === 200, `${path} → ${res.status}`);
  }
  for (const slug of PROJECTS) assert(sm.includes(`/en/work/${slug}</loc>`) && sm.includes(`hreflang="ar" href="${new URL(sm.match(/<loc>([^<]+)<\/loc>/)[1]).origin}/ar/work/${slug}"`), `sitemap misses ${slug}`);
  assert((await fetch(`${BASE}/deaa.vcf`)).status === 404, "the vCard file should be gone");
});

// ---------------------------------------------------------------- links
console.log("\nLinks & actions");
for (const lang of ["en", "ar"]) {
  await test(`[${lang}] every link on every page is real, correct and opens safely`, async () => {
    const { ctx, p } = await page({ ...devices["iPhone 14"] });
    const seen = new Set();
    for (const path of PAGES) {
      await p.goto(`${BASE}/${lang}${path}`, { waitUntil: "networkidle" });
      const links = await p.$$eval("a[href]", (as) =>
        as.map((a) => ({ href: a.getAttribute("href"), target: a.target, rel: a.rel, text: (a.getAttribute("aria-label") || a.textContent || "").trim() })),
      );
      for (const l of links) {
        // WhatsApp opens with a first line in the page's language: check it, then compare the bare link.
        if (l.href?.startsWith(EXPECTED.whatsapp + "?")) {
          const hello = new URL(l.href).searchParams.get("text") || "";
          assert(lang === "ar" ? /مرحباً DEAA/.test(hello) : /^Hi DEAA/.test(hello), `WhatsApp first line on /${lang}${path}: ${hello}`);
          l.href = EXPECTED.whatsapp;
        }
        assert(l.href && l.href !== "#", `placeholder link on /${lang}${path}`);
        assert(l.text.length > 0, `link without accessible name ${l.href}`);
        assert(!/linkedin|t\.me|telegram|twitter|x\.com/i.test(l.href), `hidden/forbidden network linked: ${l.href}`);
        if (/^https?:/.test(l.href)) {
          assert(Object.values(EXPECTED).includes(l.href), `unexpected external URL ${l.href}`);
          assert(l.target === "_blank" && l.rel.includes("noopener"), `unsafe external link ${l.href}`);
        }
        if (l.href.startsWith("mailto:")) assert(l.href === EXPECTED.email, `wrong mailto ${l.href}`);
        if (/instagram|wa\.me|snapchat|mailto:/.test(l.href)) seen.add(l.href);
        if (l.href.startsWith("/")) {
          const res = await fetch(`${BASE}${l.href}`);
          assert(res.status === 200, `internal link ${l.href} → ${res.status}`);
        }
      }
      if (path === "") {
        assert(links.some((l) => l.href === EXPECTED.instagram), "home has no Instagram button");
        assert(links.some((l) => l.href === EXPECTED.email), "home has no Email button");
      }
    }
    for (const [id, url] of Object.entries(EXPECTED)) assert(seen.has(url), `${id} missing from the site`);
    assert(p.errors.length === 0, `console errors: ${p.errors.join(" | ")}`);
    await ctx.close();
  });
}

await test("WhatsApp, Instagram and Snapchat targets answer (external check)", async () => {
  for (const url of [EXPECTED.whatsapp, EXPECTED.instagram, EXPECTED.snapchat]) {
    const res = await fetch(url, { redirect: "follow", headers: { "user-agent": "Mozilla/5.0 (iPhone)" } }).catch((e) => ({ status: `error ${e.message}` }));
    console.log(`      ${url} → ${res.status}`);
  }
});

await test("contact: no Copy email button and no message form (it is not connected yet); the email and the direct links are there", async () => {
  for (const path of ["/en/contact", "/en", "/ar/contact"]) {
    const { ctx, p } = await page({ viewport: { width: 1280, height: 900 } });
    await p.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
    assert((await p.locator(".tools, form, .contact__form").count()) === 0, `${path}: a form or Copy email is still there`);
    assert((await p.locator('.contact__email[href="mailto:deaa.alasad.nft@gmail.com"]').count()) === 1, `${path}: no email link`);
    assert((await p.locator(".direct a").count()) === 4, `${path}: direct links ${await p.locator(".direct a").count()}`);
    await ctx.close();
  }
});

await test("the bar: its links glide to the sections of the one-page home and light up as you scroll; from another page they lead back to them", async () => {
  const { ctx, p } = await page({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  const current = () => p.locator(".dock [aria-current]").textContent();
  assert((await current()) === "Home", `at the top the bar lights ${await current()}`);
  for (const label of ["Work", "About", "Contact"]) {
    await p.locator(".dock").getByRole("link", { name: label, exact: true }).click();
    await p.waitForTimeout(1800);
    const r = await p.evaluate((id) => ({ top: document.getElementById(id).getBoundingClientRect().top, bar: innerHeight - document.querySelector(".dock").getBoundingClientRect().bottom, path: location.pathname + location.hash, hidden: document.documentElement.hasAttribute("data-barhide") }), label.toLowerCase());
    // The bar is at the bottom: each section comes to rest just under the top of the screen.
    assert(r.path === `/en#${label.toLowerCase()}` && r.top >= 10 && r.top < 40 && Math.round(r.bar) === 14, `${label}: ${JSON.stringify(r)}`);
    assert(!r.hidden, `${label}: the bar slid away after its own link`);
    assert((await current()) === label, `current is ${await current()}, expected ${label}`);
  }
  await p.locator(".dock").getByRole("link", { name: "Home", exact: true }).click();
  await p.waitForTimeout(1800);
  assert((await p.evaluate(() => scrollY)) < 4 && (await current()) === "Home", "Home did not glide back to the top");
  // Plain scrolling lights the section on screen too.
  await p.evaluate(() => scrollTo({ top: document.getElementById("about").offsetTop + 200, behavior: "instant" }));
  await p.waitForTimeout(400);
  assert((await current()) === "About", `scrolled to About, the bar lights ${await current()}`);
  // From a project page, Work leads back to its section of the home page.
  await p.goto(`${BASE}/en/work/zoo`, { waitUntil: "networkidle" });
  assert((await current()) === "Work", "a project page does not light Work");
  await p.locator(".dock").getByRole("link", { name: "Work", exact: true }).click();
  await p.waitForURL((u) => u.pathname === "/en" && u.hash === "#work");
  await p.waitForTimeout(1500);
  const top = await p.evaluate(() => document.getElementById("work").getBoundingClientRect().top);
  assert(top >= 0 && top < 200, `Work section at ${top}`);
  await ctx.close();
});

await test("dock keyboard focus is visible", async () => {
  const { ctx, p } = await page({ viewport: { width: 1440, height: 900 } });
  await p.goto(`${BASE}/en/work`, { waitUntil: "networkidle" });
  await p.locator(".dock__link").first().focus();
  const outline = await p.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  assert(outline !== "none", "no focus outline");
  await ctx.close();
});

await test("phone: no menu to open; the bar at the bottom holds the four sections (Home lit at the top), the theme, the sounds and the language are at the foot of the page", async () => {
  for (const opt of [devices["iPhone 14"], { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true }])
    for (const l of ["en", "ar"]) {
      const { ctx, p } = await page(opt);
      await p.goto(`${BASE}/${l}`, { waitUntil: "networkidle" });
      const r = await p.evaluate(() => {
        const d = document.querySelector(".dock").getBoundingClientRect();
        const vis = (s) => [...document.querySelectorAll(s)].filter((e) => e.getBoundingClientRect().width > 0);
        const inside = vis(".dock__brand, .dock__link, .dock .navlang").every((e) => { const r = e.getBoundingClientRect(); return r.left >= d.left - 0.5 && r.right <= d.right + 0.5; });
        const clipped = vis(".dock__link").filter((a) => a.scrollWidth > a.clientWidth + 1).length;
        return { gap: innerHeight - d.bottom, w: d.width, vw: innerWidth, toggles: document.querySelectorAll(".mnav, .mnav__toggle, button[aria-expanded]").length, links: vis(".dock__link").map((a) => a.dataset.key), lang: vis(".dock .navlang").length, foot: [...document.querySelectorAll(".sitefoot .sitefoot__btn")].map((b) => b.className.includes("navtheme") ? "theme" : b.className.includes("navsound") ? "sound" : b.className.includes("navlangfoot") ? "lang" : "?").join(), inside, clipped, sw: document.documentElement.scrollWidth };
      });
      assert(r.toggles === 0, `a menu button is still there (${r.toggles})`);
      assert((await p.locator(".dock__link[aria-current]").getAttribute("data-key")) === "home", "Home is not lit at the top");
      assert(Math.round(r.gap) === 8 && Math.round(r.w) === r.vw - 16, `bar ${r.gap}px from the bottom, ${r.w} wide`);
      assert(r.links.join() === "home,work,about,contact", `bar holds ${r.links}`);
      assert(r.lang === 0 && r.foot === "theme,sound,lang", `language in the bar ${r.lang}, at the foot ${r.foot}`);
      assert(r.inside && r.clipped === 0 && r.sw === r.vw, `bar content overflows ${JSON.stringify(r)}`);
      await p.locator(".dock__link[data-key=about]").tap();
      await p.waitForTimeout(1800);
      const a = await p.evaluate(() => [document.querySelector(".dock__link[aria-current]")?.dataset.key, document.getElementById("about").getBoundingClientRect().top]);
      assert(a[0] === "about" && a[1] > 8 && a[1] < 30, `tap About: ${a}`);
      // Straight from the top to the last section: the films do not catch the glide.
      // The logo glides back to the top (it is the way home on phones).
      await p.locator(".dock__brand").tap();
      await p.waitForTimeout(2500);
      assert((await p.evaluate(() => scrollY)) < 4, "the logo did not glide back to the top");
      await p.locator(".dock__link[data-key=contact]").tap();
      await p.waitForTimeout(2500);
      const c = await p.evaluate(() => [document.querySelector(".dock__link[aria-current]")?.dataset.key, document.getElementById("contact").getBoundingClientRect().top]);
      assert(c[0] === "contact" && c[1] > 8 && c[1] < 30, `tap Contact from the top: ${c}`);
      await ctx.close();
    }
});

await test("language switch keeps the page, switches to Arabic RTL and is remembered", async () => {
  const { ctx, p } = await page({ viewport: { width: 1440, height: 900 } });
  await p.goto(`${BASE}/en/about`, { waitUntil: "networkidle" });
  await p.locator(".sitefoot a.navlangfoot").click();
  await p.waitForURL((u) => u.pathname === "/ar/about");
  assert((await p.getAttribute("html", "dir")) === "rtl", "not rtl");
  assert((await p.getByRole("heading", { level: 1, name: "أبعد من المألوف." }).count()) === 1, "Arabic about heading");
  const cookies = await ctx.cookies();
  assert(cookies.some((c) => c.name === "deaa-lang" && c.value === "ar"), "cookie not saved");
  await p.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  assert((await p.getAttribute("html", "lang")) === "ar", "language not remembered");
  await ctx.close();
});

// ---------------------------------------------------------------- composition
console.log("\nHome composition");
await test("1440×900: one 1120 px glass panel near the top, the first screen fits above the bar", async () => {
  const { ctx, p } = await page({ viewport: { width: 1440, height: 900 } });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  const m = await p.evaluate(() => {
    const r = (s) => document.querySelector(s).getBoundingClientRect().toJSON();
    const st = getComputedStyle(document.querySelector(".home"));
    return {
      panel: r(".home"),
      title: r(".home__title"),
      portrait: r(".home__portrait"),
      dock: r(".dock"),
      blur: st.backdropFilter || st.webkitBackdropFilter,
      bg: st.backgroundColor,
      border: st.borderTopColor,
      radius: st.borderTopLeftRadius,
      sh: document.querySelector(".home").getBoundingClientRect().bottom,
      titleSize: parseFloat(getComputedStyle(document.querySelector(".home__title")).fontSize),
      zTitle: getComputedStyle(document.querySelector(".home__title")).zIndex,
      zPortrait: getComputedStyle(document.querySelector(".home__portrait")).zIndex,
    };
  });
  assert(Math.round(m.panel.width) === 1120 && Math.round(m.panel.x) === 160, `panel ${m.panel.x}+${m.panel.width}`);
  assert(Math.round(m.panel.y) === 22, `panel top ${m.panel.y}`);
  assert(m.blur.includes("blur(16px)") && m.radius === "8px", `glass ${m.blur} ${m.radius}`);
  assert(m.bg === "rgba(255, 255, 255, 0.05)" && m.border === "rgba(255, 255, 255, 0.29)", `glass colours ${m.bg} ${m.border}`);
  assert(m.sh <= m.dock.y - 16, `the first panel runs under the bar (${m.sh}px, bar at ${m.dock.y})`);
  assert(m.portrait.y < m.title.y + m.title.height && m.portrait.y > m.title.y, "portrait does not overlap the middle of the title");
  assert(Number(m.zPortrait) > Number(m.zTitle), "portrait is not in front of the title");
  assert(m.titleSize > 160, `title only ${m.titleSize}px`);
  assert(Math.abs(m.portrait.x + m.portrait.width / 2 - (m.panel.x + m.panel.width / 2)) < 2, "portrait not centred in the panel");
  assert(Math.round(m.dock.width) === 700 && Math.round(m.dock.height) === 58, `dock ${m.dock.width}×${m.dock.height}`);
  assert(Math.round(900 - m.dock.y - m.dock.height) === 14, `dock ${900 - m.dock.y - m.dock.height}px from the bottom`);
  console.log(`      title ${m.titleSize.toFixed(0)}px, panel ${m.panel.width}×${m.panel.height.toFixed(0)}`);
  await ctx.close();
});

await test("390 px: two glass panels, 8 px margins, the first 16 px from the top, the 374×52 bar 8 px from the bottom", async () => {
  const { ctx, p } = await page({ viewport: { width: 390, height: 844 } });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  const m = await p.evaluate(() => {
    const r = (s) => document.querySelector(s).getBoundingClientRect().toJSON();
    return { a: r(".home__visual"), b: r(".home__info"), bar: r(".dock"), pt: r(".home__portrait") };
  });
  const off = m.pt.x + m.pt.width / 2 - (m.a.x + m.a.width / 2);
  assert(Math.abs(off) < 2, `portrait ${off.toFixed(1)}px off the panel centre`);
  assert(Math.round(m.a.x) === 8 && Math.round(m.a.width) === 374, `panel 1 ${m.a.x}+${m.a.width}`);
  assert(Math.round(m.b.y - m.a.bottom) === 8, `gap ${m.b.y - m.a.bottom}`);
  assert(Math.round(m.bar.width) === 374 && Math.round(m.bar.height) === 52 && Math.round(844 - m.bar.bottom) === 8, `bar ${m.bar.width}×${m.bar.height}, ${844 - m.bar.bottom}px from the bottom`);
  assert(Math.round(m.a.y) === 16, `panel 1 ${m.a.y}px from the top`);
  await ctx.close();
});

// ---------------------------------------------------------------- motion & details
console.log("\nMotion & details");
await test("age counts up from 0 and settles on 23", async () => {
  const { ctx, p } = await page({ viewport: { width: 1440, height: 900 } });
  await p.goto(`${BASE}/en`, { waitUntil: "domcontentloaded" });
  const values = new Set();
  const t0 = Date.now();
  while (Date.now() - t0 < 4000) {
    values.add(await p.locator(".stat__num").first().getAttribute("data-value"));
    await p.waitForTimeout(50);
  }
  const final = await p.locator(".stat__num").first().getAttribute("data-value");
  assert(final === "23", `ends on ${final}`);
  assert(values.size >= 6, `only ${values.size} steps seen: ${[...values].join(",")}`);
  assert((await p.locator(".stat .sr-only").first().textContent()) === "Age: 23", "screen reader text");
  await ctx.close();
});
await test("phone: the age waits at 00 until it is scrolled into view, then counts to 23", async () => {
  const { ctx, p } = await page({ ...devices["iPhone 14"] });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  await p.waitForTimeout(3000);
  const before = await p.locator(".stat__num").first().getAttribute("data-value");
  assert(before === "00", `counted before it was seen: ${before}`);
  await p.locator(".stat").first().scrollIntoViewIfNeeded();
  await p.evaluate(() => window.scrollBy(0, 120));
  const values = new Set();
  const t0 = Date.now();
  while (Date.now() - t0 < 3500) {
    values.add(await p.locator(".stat__num").first().getAttribute("data-value"));
    await p.waitForTimeout(50);
  }
  const after = await p.locator(".stat__num").first().getAttribute("data-value");
  assert(after === "23" && values.size >= 6, `after scrolling: ${[...values].join(",")}`);
  await ctx.close();
});
await test("reduced motion: the age is 23 straight away", async () => {
  const { ctx, p } = await page({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  await p.waitForTimeout(200);
  assert((await p.locator(".stat__num").first().getAttribute("data-value")) === "23", "age not shown at once");
  await ctx.close();
});
await test("live Amman clock shows the current time in Jordan", async () => {
  const { ctx, p } = await page({ viewport: { width: 1440, height: 900 } });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  const shown = await p.locator(".clock__time").textContent();
  const expected = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Amman", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
  assert(/^\d{2}:\d{2}$/.test(shown), `clock shows ${shown}`);
  const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  assert(Math.abs(toMin(shown) - toMin(expected)) <= 1, `clock ${shown}, Amman is ${expected}`);
  await ctx.close();
});
await test("Share this site (the icon in the bar): the phone share sheet gets the site's address; without one the link is copied and the button says so", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] });
  await p.goto(`${BASE}/en/contact`, { waitUntil: "networkidle" });
  await p.evaluate(() => { delete Navigator.prototype.share; });
  await p.locator(".dock__share").click();
  await p.waitForTimeout(300);
  assert((await p.locator(".dock__share").getAttribute("aria-label")) === "Link copied", "no Link copied");
  const copied = await p.evaluate(() => navigator.clipboard.readText());
  assert(copied === `${new URL(BASE).origin}/en`, `copied ${copied}`);
  await p.goto(`${BASE}/ar/contact`, { waitUntil: "networkidle" });
  await p.evaluate(() => { window.__shared = null; navigator.share = async (d) => { window.__shared = d; }; });
  await p.locator(".dock__share").click();
  await p.waitForTimeout(300);
  const shared = await p.evaluate(() => window.__shared);
  assert(shared && shared.url === `${new URL(BASE).origin}/ar` && /DEAA/.test(shared.title), `shared ${JSON.stringify(shared)}`);
  assert(p.errors.length === 0, `console errors: ${p.errors.join(" | ")}`);
  await ctx.close();
});

await test("home: WhatsApp is there (with its first line); Save contact is gone; Share is in the bar, once, on every page", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 } });
  for (const path of PAGES) {
    await p.goto(`${BASE}/en${path}`, { waitUntil: "networkidle" });
    if (path === "") assert((await p.locator(`.home a[href^="${EXPECTED.whatsapp}?text="]`).count()) === 1, "no WhatsApp on home");
    assert((await p.getByRole("link", { name: /save (my )?contact/i }).count()) === 0, `Save contact on ${path || "/"}`);
    const shares = await p.getByRole("button", { name: /^share/i }).count();
    const inBar = await p.locator(".sitenav .dock__share").count();
    assert(shares === 1 && inBar === 1, `Share on ${path || "/"}: ${shares} (in the bar: ${inBar})`);
    assert((await p.locator('a[href$=".vcf"]').count()) === 0, `vCard link on ${path || "/"}`);
  }
  await ctx.close();
});
await test("mouse: glass light, title/portrait depth and letter weight react; nothing on touch", async () => {
  const { ctx, p } = await page({ viewport: { width: 1440, height: 900 } });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  await p.waitForTimeout(2500);
  await p.mouse.move(1150, 230, { steps: 4 });
  await p.waitForTimeout(1000);
  const r = await p.evaluate(() => ({
    on: document.querySelector(".home").hasAttribute("data-fx-on"),
    light: getComputedStyle(document.querySelector(".home"), "::before").opacity,
    title: getComputedStyle(document.querySelector(".home__title")).translate,
    portrait: getComputedStyle(document.querySelector(".home__portrait-inner")).translate,
    weight: Math.max(...[...document.querySelectorAll(".home__title .split__part")].map((e) => Number(getComputedStyle(e).fontWeight))),
  }));
  assert(r.on && Number(r.light) > 0.9, `light ${r.on} ${r.light}`);
  assert(r.title !== "none" && r.portrait !== "none" && r.title !== r.portrait, `depth ${r.title} / ${r.portrait}`);
  assert(r.weight >= 700, `hovered letter weight ${r.weight}`);
  await ctx.close();
  const phone = await page({ ...devices["iPhone 14"] });
  await phone.p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  await phone.p.tap(".home__visual");
  assert(!(await phone.p.evaluate(() => document.querySelector(".home").hasAttribute("data-fx-on"))), "pointer effects on a touch screen");
  await phone.ctx.close();
});
await test("bar indicator slides to the section; no page numbers or small words over the titles; ticker and grain are in place", async () => {
  const { ctx, p } = await page({ viewport: { width: 1440, height: 900 } });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  await p.evaluate(() => {
    window.__xs = [];
    const t0 = performance.now();
    (function loop() {
      window.__xs.push(document.querySelector(".dock__indicator").getBoundingClientRect().x);
      if (performance.now() - t0 < 2000) requestAnimationFrame(loop);
    })();
  });
  await p.locator(".dock").getByRole("link", { name: "About", exact: true }).click();
  await p.waitForTimeout(150);
  // The slide is a CSS transition: it must be running right after the click.
  const sliding = await p.evaluate(() =>
    document
      .querySelector(".dock__indicator")
      .getAnimations()
      .some((a) => a instanceof CSSTransition && /inset-inline-start|left|right/.test(a.transitionProperty)),
  );
  await p.waitForTimeout(2100);
  const xs = await p.evaluate(() => window.__xs);
  const x0 = xs[0];
  const x1 = xs.at(-1);
  // Frames that are neither the start nor the resting place (the spring may overshoot past x1).
  const between = new Set(xs.filter((x) => Math.abs(x - x0) > 5 && Math.abs(x - x1) > 5).map(Math.round));
  assert(x1 - x0 > 250, `indicator moved ${x1 - x0}px`);
  // Frame counts depend on the machine (this one renders without a GPU), so
  // either several in-between frames or the running transition will do.
  assert(sliding || between.size >= 5, `no slide seen: ${[...new Set(xs.map(Math.round))].join(",")}`);
  assert((await p.locator(".pindex, .home__index, .phead__top, .rollnum").count()) === 0, "page numbers or the word over a title are still there");
  assert((await p.locator(".marquee__item").count()) >= 2, "ticker missing");
  const anim = await p.evaluate(() => getComputedStyle(document.querySelector(".marquee__track")).animationName);
  assert(anim === "marquee", `ticker animation ${anim}`);
  assert((await p.locator(".grain").count()) === 1, "grain missing");
  await ctx.close();
});
await test("analytics script is not loaded off Vercel (no 404s)", async () => {
  const html = await (await fetch(`${BASE}/en`)).text();
  assert(!html.includes("/_vercel/insights"), "analytics script on a non-Vercel host");
});

await test("age, height and weight roll like odometers and rest on 23, 183 and 60", async () => {
  const { ctx, p } = await page({ viewport: { width: 1440, height: 900 } });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  await p.waitForTimeout(4600);
  const digits = await p.evaluate(() =>
    [...document.querySelectorAll(".stat__num .odo")].map((reel) => {
      const strip = reel.querySelector(".odo__strip").getBoundingClientRect();
      const cell = reel.getBoundingClientRect();
      return Math.round((cell.top - strip.top) / cell.height);
    }),
  );
  // Age, then height and weight: every reel rests on its digit.
  assert(digits.join("") === "2318360", `reels rest on ${digits.join("")}`);
  await ctx.close();
});
await test("intro: the deaa logo draws itself on the first visit only, lifts away and never blocks clicks", async () => {
  const { ctx, p } = await page({ viewport: { width: 1440, height: 900 } });
  await p.goto(`${BASE}/en`, { waitUntil: "domcontentloaded" });
  const first = await p.evaluate(() => {
    const el = document.querySelector(".intro");
    const cs = getComputedStyle(el);
    const ink = [...el.querySelectorAll(".deaa-mark__ink")];
    return { display: cs.display, events: cs.pointerEvents, letters: ink.length, drawing: ink.map((i) => getComputedStyle(i).animationName) };
  });
  assert(first.display !== "none" && first.events === "none" && first.letters === 4 && first.drawing.every((n) => n === "intro-draw"), JSON.stringify(first));
  await p.waitForTimeout(2400);
  assert((await p.evaluate(() => getComputedStyle(document.querySelector(".intro")).visibility)) === "hidden", "intro still showing");
  await p.reload({ waitUntil: "domcontentloaded" });
  assert((await p.evaluate(() => getComputedStyle(document.querySelector(".intro")).display)) === "none", "intro played twice");
  await ctx.close();
  const calm = await page({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await calm.p.goto(`${BASE}/en`, { waitUntil: "domcontentloaded" });
  assert((await calm.p.evaluate(() => getComputedStyle(document.querySelector(".intro")).display)) === "none", "intro with reduced motion");
  await calm.ctx.close();
});
await test("theme: the toggle switches to light, is remembered without a flash, and switches back", async () => {
  const { ctx, p } = await page({ viewport: { width: 1440, height: 900 } });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  const toggle = p.locator(".sitefoot .navtheme");
  assert((await toggle.textContent()).includes("Switch to light mode"), "label in dark mode");
  await toggle.click();
  await p.waitForTimeout(1100);
  const light = await p.evaluate(() => ({
    theme: document.documentElement.dataset.theme,
    saved: localStorage.getItem("deaa-theme"),
    text: getComputedStyle(document.body).color,
    meta: document.querySelector('meta[name="theme-color"]').content,
  }));
  assert(light.theme === "light" && light.saved === "light", JSON.stringify(light));
  assert(light.text === "rgb(14, 14, 14)" && light.meta === "#e9e9e9", JSON.stringify(light));
  assert((await toggle.textContent()).includes("Switch to dark mode"), "label in light mode");
  // On the next visit the theme is set before the first paint (inline script).
  await p.goto(`${BASE}/en/about`, { waitUntil: "commit" });
  await p.waitForSelector("main", { state: "attached" });
  assert((await p.evaluate(() => document.documentElement.dataset.theme)) === "light", "theme not restored before paint");
  await p.waitForLoadState("networkidle");
  assert(p.errors.length === 0, `console errors: ${p.errors.join(" | ")}`);
  await p.locator(".sitefoot .navtheme").click();
  await p.waitForTimeout(1100);
  assert((await p.evaluate(() => document.documentElement.dataset.theme)) === "dark", "did not switch back");
  await ctx.close();
});
await test("no ring follows the mouse; buttons still lean towards it", async () => {
  const { ctx, p } = await page({ viewport: { width: 1440, height: 900 } });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  await p.waitForTimeout(2600);
  const chip = p.locator(".home__links .chip").first();
  const box = await chip.boundingBox();
  await p.mouse.move(100, 100);
  await p.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.5, { steps: 6 });
  await p.waitForTimeout(700);
  const r = await p.evaluate(() => ({ ring: document.querySelectorAll(".cursor, .cursor__lens").length, lean: getComputedStyle(document.querySelector(".home__links .chip")).translate }));
  assert(r.ring === 0, "a cursor ring is still there");
  assert(r.lean !== "none" && !r.lean.startsWith("0px 0px"), `magnet ${r.lean}`);
  await ctx.close();
});
await test("links decode on hover (scramble) and settle on the exact text", async () => {
  const { ctx, p } = await page({ viewport: { width: 1440, height: 900 } });
  await p.goto(`${BASE}/en/contact`, { waitUntil: "networkidle" });
  await p.waitForTimeout(1500);
  const email = "deaa.alasad.nft@gmail.com";
  await p.locator(".contact__email").hover();
  await p.waitForTimeout(150);
  const mid = await p.locator(".contact__email .scramble").textContent();
  await p.waitForTimeout(800);
  const end = await p.locator(".contact__email .scramble").textContent();
  assert(mid !== email && mid.length === email.length, `no scramble: ${mid}`);
  assert(end === email, `settled on ${end}`);
  assert((await p.locator(".contact__email").getAttribute("href")) === `mailto:${email}`, "href changed");
  assert((await p.locator(".contact__email .sr-only").textContent()) === email, "screen reader text");
  await ctx.close();
});
await test("business card: name, tagline and number in front, a real soft QR on the back that opens the site; spins on click and key", async () => {
  const { ctx, p } = await page({ viewport: { width: 1440, height: 900 } });
  await p.goto(`${BASE}/en/contact`, { waitUntil: "networkidle" });
  const card = p.getByRole("button", { name: "DEAA business card. Press to turn it over." });
  await p.locator(".bcard-stage").scrollIntoViewIfNeeded();
  const front = await p.locator(".bcard--main .bcard__front").textContent();
  assert(front.includes("DEAA") && front.includes("Better Call DEAA") && front.includes("00962781205234"), `front: ${front}`);
  assert(!/@|instagram|snapchat/i.test(front), "front has more than the name, phrase and number");
  assert((await p.locator(".bcard--main .bcard__front svg.bcard__mark path").count()) >= 4, "no DEAA wordmark");
  const back = p.locator(".bcard--main .bcard__back");
  assert(((await back.textContent()) || "").trim() === "", "back has text besides the QR");
  assert((await back.locator("svg.bcard__qr").count()) === 1, "no QR on the back");
  assert((await back.locator("svg.bcard__qr").getAttribute("data-real")) === "true", "the QR should be real");
  // The soft QR as drawn on the page, white on the card's black, must read as the site's address
  // at a phone-camera size and a small one.
  const svg = await back.locator("svg.bcard__qr").evaluate((el) => {
    const c = el.cloneNode(true);
    c.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    c.setAttribute("style", "background:#111;color:#f4f4f2");
    c.querySelector("path").setAttribute("fill", "#f4f4f2");
    return c.outerHTML;
  });
  const dec = await browser.newPage();
  for (const px of [320, 140]) {
    const res = await dec.evaluate(async ({ svg, px }) => {
      const img = new Image();
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
      await img.decode();
      const c = document.createElement("canvas");
      c.width = c.height = px;
      const x = c.getContext("2d");
      x.fillStyle = "#111";
      x.fillRect(0, 0, px, px);
      x.drawImage(img, 0, 0, px, px);
      return [...x.getImageData(0, 0, px, px).data];
    }, { svg, px });
    const hit = jsQR(Uint8ClampedArray.from(res), px, px, { inversionAttempts: "attemptBoth" });
    assert(hit?.data === QR_URL, `QR at ${px}px reads ${hit?.data}`);
  }
  await dec.close();
  await card.click({ force: true }); // it floats, so it is never "stable"
  await p.waitForTimeout(1800);
  const turned = await p.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector(".bcard--main .bcard__spin")).transform).m11);
  assert((await card.getAttribute("aria-pressed")) === "true", "not pressed");
  assert(turned < -0.95, `not turned: ${turned}`);
  await card.press("Enter");
  assert((await card.getAttribute("aria-pressed")) === "false", "keyboard did not turn it back");
  await ctx.close();
});
await test("about and work show the real details: Now, the path, and the app in progress", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 } });
  for (const [lang, must] of [
    ["en", ["Now", "Path", "Food & Beverage", "Geneva Hotel", "four-star", "2025 – 2026", "The Hashemite University", "Year 3", "My first app", "In progress", "AI Automation", "3D"]],
    ["ar", ["الآن", "المسيرة", "الطعام والشراب", "فندق جنيفا", "أربع نجوم", "2025 – 2026", "الجامعة الهاشمية", "تطبيقي الأول", "قيد العمل"]],
  ]) {
    await p.goto(`${BASE}/${lang}/about`, { waitUntil: "networkidle" });
    const text = await p.locator("main").textContent();
    for (const m of must) assert(text.includes(m), `[${lang}] about is missing "${m}"`);
    await p.goto(`${BASE}/${lang}/work`, { waitUntil: "networkidle" });
    const work = await p.locator(".progress").textContent();
    assert(work.includes(lang === "en" ? "In progress" : "قيد العمل"), `[${lang}] work: no app card`);
  }
  await ctx.close();
});
await test("Arabic headings use Reem Kufi; inner pages end with the DEAA sign-off", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 } });
  await p.goto(`${BASE}/ar/about`, { waitUntil: "networkidle" });
  const r = await p.evaluate(async () => {
    await document.fonts.ready;
    const h1 = getComputedStyle(document.querySelector(".phead__title")).fontFamily;
    const loaded = [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family);
    return { h1, loaded, sign: document.querySelector(".bigmark")?.textContent, anim: getComputedStyle(document.querySelector(".bigmark__text")).animationName };
  });
  assert(/arabicDisplay/i.test(r.h1) && r.loaded.some((f) => /arabicDisplay/i.test(f)), JSON.stringify(r));
  assert(r.sign === "DEAA" && r.anim === "bigmark-fill", `sign-off ${r.sign} ${r.anim}`);
  await ctx.close();
});
await test("typing “deaa” reveals the secret (also on an Arabic keyboard layout)", async () => {
  const { ctx, p } = await page({ viewport: { width: 1440, height: 900 } });
  await p.goto(`${BASE}/ar`, { waitUntil: "networkidle" });
  for (const code of ["KeyD", "KeyE", "KeyA", "KeyA"]) await p.keyboard.press(code);
  await p.waitForTimeout(200);
  const r = await p.evaluate(() => ({ stars: document.querySelectorAll(".egg__star").length, toast: document.querySelector(".toast")?.textContent }));
  assert(r.stars > 10 && r.toast?.includes("وجدت السرّ"), JSON.stringify(r));
  await ctx.close();
});
await test("phone: a short tick on taps, the portrait follows the tilt, the title rises on scroll", async () => {
  const { ctx, p } = await page({ ...devices["Pixel 7"] });
  await p.addInitScript(() => {
    window.__buzz = [];
    navigator.vibrate = (ms) => (window.__buzz.push(ms), true);
  });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  await p.tap(".dock__link[data-key=home]");
  assert((await p.evaluate(() => window.__buzz.length)) === 1, "no vibration on tap");
  await p.waitForTimeout(400);
  // The listener is attached after hydration: keep tilting until it answers (at most 3 s).
  await p
    .waitForFunction(() => {
      window.dispatchEvent(new DeviceOrientationEvent("deviceorientation", { alpha: 0, beta: 60, gamma: 20 }));
      return document.querySelector(".home").style.getPropertyValue("--px") !== "";
    }, null, { timeout: 3000, polling: 100 })
    .catch(() => {});
  const tilt = await p.evaluate(() => [document.querySelector(".home").style.getPropertyValue("--px"), document.querySelector(".home").style.getPropertyValue("--py")]);
  assert(tilt[0] === "0.800" && tilt[1] === "0.600", `tilt ${tilt}`);
  const before = await p.evaluate(() => getComputedStyle(document.querySelector(".home__title")).transform);
  await p.evaluate(() => window.scrollTo(0, 260));
  await p.waitForTimeout(300);
  const after = await p.evaluate(() => getComputedStyle(document.querySelector(".home__title")).transform);
  assert(before !== after && after !== "none", `title on scroll: ${before} → ${after}`);
  await ctx.close();
});

// ---------------------------------------------------------------- contact
console.log("\nContact API (the form itself is off until it is connected)");
await test("server validation, spam traps and origin check", async () => {
  const post = (body, headers = {}) =>
    fetch(`${BASE}/api/contact`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });
  const good = { name: "QA Bot", email: "qa@example.com", subject: "Hello", message: "This is a test message.", startedAt: Date.now() - 10_000 };
  let r = await post({ ...good, email: "bad" });
  assert(r.status === 400 && (await r.json()).fields.email.code === "invalidEmail", "invalid email accepted");
  r = await post({ ...good, company: "spam inc" });
  assert(r.status === 200, "honeypot should be silently accepted");
  r = await post({ ...good, startedAt: Date.now() });
  assert(r.status === 200, "too-fast submit should be silently accepted");
  r = await post(good, { origin: "https://evil.example" });
  assert(r.status === 403, `cross-origin → ${r.status}`);
  r = await fetch(`${BASE}/api/contact`, { method: "POST", body: "x".repeat(30_000) });
  assert(r.status === 413, `oversize → ${r.status}`);
  r = await post(good);
  const j = await r.json();
  console.log(`      valid message → ${r.status} ${JSON.stringify(j)}`);
  assert([200, 503].includes(r.status), `unexpected ${r.status}`);
});

// ---------------------------------------------------------------- layout
console.log("\nResponsive layout");
const sizes = [[1440, 900], [1280, 800], [1024, 768], [810, 1080], [390, 844], [375, 812], [320, 640]];
for (const lang of ["en", "ar"]) {
  await test(`[${lang}] no horizontal overflow on any page at ${sizes.map((s) => s[0]).join(", ")} px`, async () => {
    const { ctx, p } = await page({ viewport: { width: 390, height: 844 } });
    const bad = [];
    for (const [w, h] of sizes) {
      await p.setViewportSize({ width: w, height: h });
      for (const path of PAGES) {
        await p.goto(`${BASE}/${lang}${path}`, { waitUntil: "networkidle" });
        const over = await p.evaluate(() => {
          const vw = document.documentElement.clientWidth;
          const offenders = [...document.querySelectorAll("body *")]
            .filter((el) => {
              const r = el.getBoundingClientRect();
              return r.width && (r.right > vw + 1 || r.left < -1);
            })
            // The portrait and the ticker are deliberately wider than their frames, which clip them.
            .filter((el) => !el.closest(".home__portrait, .skip-link, .hp, .backdrop, .marquee, .progress__bar, .reels, .hscroll, .bcard-stage, .cursor, .glints"));
          return { sw: document.documentElement.scrollWidth, vw, offenders: offenders.slice(0, 3).map((e) => e.className || e.tagName) };
        });
        if (over.sw > over.vw || over.offenders.length) bad.push(`${w}px ${path || "/"}: scrollWidth ${over.sw}/${over.vw} ${over.offenders.join(",")}`);
      }
    }
    assert(bad.length === 0, bad.join("\n"));
    await ctx.close();
  });
}

await test("touch targets on phones: the bar's links 44 px tall and at least 40 px wide, every other control (the language, the foot's buttons) ≥ 24 px", async () => {
  const { ctx, p } = await page({ ...devices["iPhone 14"] });
  const bad = [];
  for (const path of PAGES) {
    await p.goto(`${BASE}/en${path}`, { waitUntil: "networkidle" });
    const r = await p.evaluate(() => {
      const box = (e) => e.getBoundingClientRect();
      const big = [...document.querySelectorAll(".dock__link, .dock__brand")].map(box).filter((b) => b.width && (b.width < 40 || b.height < 44)).length;
      const small = [...document.querySelectorAll("main a, main button, .dock .navlang, .sitefoot button")]
        .filter((e) => !e.closest(".hp, .form__status, .skip-link"))
        .map(box)
        .filter((b) => b.width && (b.width < 24 || b.height < 24)).length;
      return big + small;
    });
    if (r) bad.push(`${path || "/"}: ${r}`);
  }
  assert(bad.length === 0, `small targets ${bad.join(", ")}`);
  await ctx.close();
});

await test("reduced motion: the home composition is at rest immediately", async () => {
  const { ctx, p } = await page({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await p.goto(`${BASE}/en`, { waitUntil: "load" });
  await p.waitForTimeout(150);
  const r = await p.evaluate(() => ({
    letter: getComputedStyle(document.querySelector(".home__title .split__part")).opacity,
    portrait: getComputedStyle(document.querySelector(".home__portrait")).transform,
  }));
  assert(Number(r.letter) === 1, `letter opacity ${r.letter}`);
  assert(r.portrait === "none" || r.portrait === "matrix(1, 0, 0, 1, 0, 0)", `portrait transform ${r.portrait}`);
  await ctx.close();
});

// ---------------------------------------------------------------- a11y
console.log("\nAccessibility (axe-core, WCAG 2.1 A/AA)");
for (const theme of ["dark", "light"]) for (const lang of ["en", "ar"]) {
  for (const [vw, vh] of [[1440, 900], [390, 844]]) {
    await test(`[${lang}${theme === "light" ? ", light" : ""}] ${vw}px: no axe violations and one h1 on every page`, async () => {
      const { ctx, p } = await page({ viewport: { width: vw, height: vh }, reducedMotion: "reduce" });
      if (theme === "light") await p.addInitScript(() => localStorage.setItem("deaa-theme", "light"));
      const out = [];
      for (const path of PAGES) {
        await p.goto(`${BASE}/${lang}${path}`, { waitUntil: "networkidle" });
        await scrollThrough(p);
        await p.addScriptTag({ content: axeSource });
        const result = await p.evaluate(async () =>
          axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } }),
        );
        for (const x of result.violations) out.push(`${path || "/"} ${x.id} (${x.nodes.length}): ${x.nodes[0]?.target.join(" ")}`);
        const h1 = await p.locator("h1").count();
        if (h1 !== 1) out.push(`${path || "/"}: ${h1} h1 elements`);
      }
      assert(out.length === 0, out.join("\n"));
      await ctx.close();
    });
  }
}

// ---------------------------------------------------------------- portfolio
console.log("\nPortfolio & gallery");
// Plays with sound only after a real press, as browsers do on a first visit.
const SOUND_LOCK = () => {
  let ok = false;
  addEventListener("pointerdown", () => (ok = true), true);
  addEventListener("keydown", () => (ok = true), true);
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    if (!this.muted && !ok) return Promise.reject(new DOMException("blocked", "NotAllowedError"));
    return play.call(this);
  };
};
const toReel = (p, i) =>
  p.evaluate((i) => {
    const m = document.querySelectorAll(".reel__screen")[i];
    scrollTo({ top: m.getBoundingClientRect().top + scrollY + m.offsetHeight / 2 - innerHeight / 2, behavior: "instant" });
  }, i);
const reelState = (p) =>
  p.evaluate(() => {
    const v = document.querySelector(".reel[data-active] .reel__video");
    return { title: v?.closest(".reel")?.dataset.title, playing: !!v && !v.paused, muted: v?.muted, src: v?.currentSrc, sound: document.querySelector(".reels").dataset.sound };
  });

await test("work: three reels, the one in the middle plays in full with its sound; posters lead to their pages, brands labelled", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 } });
  await p.goto(`${BASE}/en/work`, { waitUntil: "networkidle" });
  assert((await p.locator(".reel").count()) === 3, "three reels");
  assert((await p.locator(".poster").count()) === 0 && (await p.locator(".stage").count()) === 7, "seven scenes, no framed prints");
  assert(!(await p.content()).includes("red-bull"), "the Red Bull film is still there");
  // Said once, at the end (after the prints).
  assert((await p.locator(".block__note").getByText("Personal 3D work, not commissioned by or affiliated with the brands shown.").count()) === 1, "brand notes");
  assert(await p.locator(".block__note").first().isVisible(), "brand note");
  assert((await reelState(p)).playing === false, "a reel plays before any is on screen");
  const titles = ["Toyota Supra — 3D", "Ford Mustang — 3D", "Mercedes-AMG — 3D"];
  for (let i = 0; i < 3; i++) {
    await toReel(p, i);
    await p.waitForFunction((t) => { const v = document.querySelector(".reel[data-active] .reel__video"); return v?.closest(".reel")?.dataset.title === t && !v.paused && v.currentTime > 0.2; }, titles[i], { timeout: 8000 });
    const st = await reelState(p);
    assert(st.src.endsWith("/film.mp4") && st.muted === false && st.sound === "on", `reel ${i + 1}: ${JSON.stringify(st)}`);
    assert((await p.locator(".reel[data-active]").count()) === 1, "one reel at a time");
  }
  // Each film has its own video, ready to start the moment it is swiped to; only one ever plays.
  assert((await p.locator(".reels video").count()) === 3, "one video per film");
  assert((await p.evaluate(() => [...document.querySelectorAll(".reel__video")].filter((v) => !v.paused).length)) === 1, "more than one film plays");
  await p.locator(".stages").scrollIntoViewIfNeeded();
  await p.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  await p.waitForTimeout(600);
  assert(!(await p.evaluate(() => [...document.querySelectorAll(".reel__video")].some((v) => !v.paused))), "a film keeps playing off screen");
  const href = await p.locator(".stage__title a").first().getAttribute("href");
  await p.locator(".stage__title a").first().scrollIntoViewIfNeeded();
  await p.waitForTimeout(300);
  await p.locator(".stage__title a").first().click();
  await p.waitForURL(`**${href}`);
  assert((await p.locator("h1").count()) === 1, "project h1");
  await ctx.close();
});
await test("reels: before the first touch a film plays muted with a hint; a touch gives it sound; the picture pauses and plays; the sound button mutes", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(SOUND_LOCK);
  await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  await p.goto(`${BASE}/en/work`, { waitUntil: "networkidle" });
  await toReel(p, 0);
  await p.waitForFunction(() => { const v = document.querySelector(".reel[data-active] .reel__video"); return v && !v.paused; }, null, { timeout: 8000 });
  let st = await reelState(p);
  assert(st.muted && st.sound === "tap", `before a touch: ${JSON.stringify(st)}`);
  assert(await p.locator(".reel[data-active] .reel__hint").isVisible(), "no tap-for-sound hint");
  // Any press on the page gives the film its sound (here: on the empty margin).
  await p.mouse.click(8, 450);
  await p.waitForTimeout(200);
  st = await reelState(p);
  assert(st.playing && !st.muted && st.sound === "on", `after a touch: ${JSON.stringify(st)}`);
  // The next film starts with its sound straight away.
  await toReel(p, 1);
  await p.waitForFunction(() => document.querySelector(".reel[data-active] .reel__video")?.closest(".reel")?.dataset.title === "Ford Mustang — 3D" && !document.querySelector(".reel[data-active] .reel__video").paused, null, { timeout: 8000 });
  assert((await reelState(p)).muted === false, "the next film is muted");
  const toggle = p.getByRole("button", { name: "Pause: Ford Mustang — 3D" });
  await toggle.click();
  await p.waitForTimeout(200);
  assert((await reelState(p)).playing === false, "a press did not pause");
  await p.getByRole("button", { name: "Play: Ford Mustang — 3D" }).press("Enter");
  await p.waitForTimeout(300);
  assert((await reelState(p)).playing, "Enter did not play");
  const sound = p.locator(".reel[data-active] .reel__sound");
  assert((await sound.getAttribute("aria-pressed")) === "true", "sound button not pressed");
  await sound.click();
  st = await reelState(p);
  assert(st.muted && st.playing && st.sound === "off" && (await sound.getAttribute("aria-pressed")) === "false", `mute: ${JSON.stringify(st)}`);
  // The choice holds for the next film.
  await toReel(p, 2);
  await p.waitForFunction(() => document.querySelector(".reel[data-active] .reel__video")?.closest(".reel")?.dataset.title === "Mercedes-AMG — 3D", null, { timeout: 8000 });
  await p.waitForTimeout(300);
  assert((await reelState(p)).muted, "sound came back on");
  await p.addScriptTag({ content: axeSource });
  const v = await p.evaluate(async () => (await window.axe.run(document.querySelector(".reels"), { runOnly: ["wcag2a", "wcag2aa"] })).violations.map((x) => x.id));
  assert(v.length === 0, `axe on the reels: ${v}`);
  await ctx.close();
});
await test("phone: a reel fills the screen with its title over the picture, and a tap gives sound", async () => {
  const { ctx, p } = await page({ ...devices["iPhone 13"] });
  await ctx.addInitScript(SOUND_LOCK);
  await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  await p.goto(`${BASE}/ar/work`, { waitUntil: "networkidle" });
  await toReel(p, 0);
  await p.waitForFunction(() => { const v = document.querySelector(".reel[data-active] .reel__video"); return v && !v.paused; }, null, { timeout: 8000 });
  const box = await p.evaluate(() => {
    const s = document.querySelector(".reel[data-active] .reel__screen").getBoundingClientRect();
    const t = document.querySelector(".reel[data-active] .reel__title").getBoundingClientRect();
    return { w: s.width, vw: innerWidth, h: s.height, vh: innerHeight, inside: t.top > s.top && t.bottom < s.bottom };
  });
  assert(box.w > box.vw * 0.7 && box.h > box.vh * 0.55 && box.inside, JSON.stringify(box));
  assert((await reelState(p)).sound === "tap", "sound before a tap");
  await p.locator(".reel[data-active] .reel__toggle").tap();
  await p.waitForTimeout(300);
  const st = await reelState(p);
  assert(st.playing && !st.muted, `after a tap: ${JSON.stringify(st)}`);
  // A phone plays the light copy of the film (540 × 960); the original stays for large screens.
  assert(st.src.endsWith("/film-sm.mp4"), `phone plays ${st.src}`);
  assert((await p.evaluate(() => document.querySelector(".reel[data-active] .reel__video").videoWidth)) === 540, "not the 540 px copy");
  await ctx.close();
});
await test("project pages: the full film has controls and sound, brands are labelled, stills open in the viewer", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 } });
  for (const slug of PROJECTS) {
    const res = await p.goto(`${BASE}/en/work/${slug}`, { waitUntil: "networkidle" });
    assert(res.status() === 200, `${slug} → ${res.status()}`);
    assert((await p.locator("h1").count()) === 1, `${slug} h1`);
  }
  await p.goto(`${BASE}/en/work/supra`, { waitUntil: "networkidle" });
  const v = p.locator(".pfilm video");
  assert((await v.getAttribute("controls")) !== null, "no controls");
  assert((await v.evaluate((el) => el.currentSrc)).endsWith("/film.mp4"), "not the full film on a large screen");
  assert(await p.getByText("Personal 3D work, not commissioned by or affiliated with the brands shown.").isVisible(), "brand note");
  await v.evaluate((el) => { el.muted = true; return el.play(); });
  await p.waitForFunction(() => document.querySelector(".pfilm video").currentTime > 0.3, null, { timeout: 8000 });
  const items = p.locator(".masonry__item");
  assert((await items.count()) === 3, "three stills");
  await items.first().click();
  await p.getByRole("dialog").waitFor();
  await p.keyboard.press("Escape");
  await p.getByRole("dialog").waitFor({ state: "detached" });
  await p.goto(`${BASE}/ar/work/zoo`, { waitUntil: "networkidle" });
  assert((await p.locator(".pfilm").count()) === 0 && (await p.locator(".project__cover img").count()) === 1, "poster page shows the image");
  assert(!(await p.locator("main").textContent()).includes("العلامات التجارية"), "brand note on a poster");
  await ctx.close();
});
await test("no fire: nothing burns on arriving at Work or at a project", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  await p.goto(`${BASE}/en/about`, { waitUntil: "networkidle" });
  await p.locator(".dock__link[data-key=work]").click();
  await p.waitForURL((u) => u.pathname === "/en" && u.hash === "#work");
  await p.waitForTimeout(700);
  assert((await p.locator(".burn, .cinema:not(dialog), dialog.cinema[open]").count()) === 0, "a burn or the old cinema on Work");
  await p.goto(`${BASE}/en/work/zoo`, { waitUntil: "networkidle" });
  assert((await p.locator(".burn").count()) === 0, "a burn on a project page");
  // A poster page still takes the poster's colour.
  assert(await p.evaluate(() => document.documentElement.hasAttribute("data-amb")), "no page light on a poster page");
  await ctx.close();
});
await test("scroll colour: the page takes the colours of the frame playing, changing with the film, blends between films, then each poster's", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 } });
  await p.goto(`${BASE}/en/work`, { waitUntil: "networkidle" });
  const centre = (i) => p.evaluate((i) => {
    const m = document.querySelectorAll(".reel__screen")[i];
    return m.getBoundingClientRect().top + scrollY + m.offsetHeight / 2 - innerHeight / 2;
  }, i);
  const light = () => p.evaluate(() => [document.documentElement.hasAttribute("data-amb"), document.documentElement.style.getPropertyValue("--amb")]);
  assert(!(await light())[0], "light before the films");
  const seen = new Set();
  for (let i = 0; i < 3; i++) {
    await p.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), await centre(i));
    // The film plays; its frames give the light.
    await p.waitForFunction((i) => !!document.querySelectorAll(".reel")[i].dataset.live, i, { timeout: 8000 });
    await p.waitForTimeout(300);
    // The page follows within a frame of each new colour.
    const ok = await p
      .waitForFunction((i) => {
        const a = document.documentElement.style.getPropertyValue("--amb").split(" ").map(Number);
        const l = (document.querySelectorAll(".reel")[i].dataset.live ?? "").split(" ").map(Number);
        return document.documentElement.hasAttribute("data-amb") && l.length === 3 && a.every((v, k) => Math.abs(v - l[k]) <= 12);
      }, i, { timeout: 4000 })
      .then(() => true, () => false);
    const [amb, live] = await p.evaluate((i) => [document.documentElement.style.getPropertyValue("--amb"), document.querySelectorAll(".reel")[i].dataset.live], i);
    assert(ok, `film ${i + 1}: page ${amb}, frame ${live}`);
    for (let k = 0; k < 6; k++) {
      seen.add((await light())[1]);
      await p.waitForTimeout(400);
    }
  }
  assert(seen.size >= 4, `the light does not change with the films: ${[...seen].join(" | ")}`);
  // Halfway between the Mustang and the AMG the colour is a mix of both.
  await p.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), ((await centre(1)) + (await centre(2))) / 2);
  await p.waitForTimeout(150);
  const mid = (await light())[1].split(" ").map(Number);
  const [a, b] = await p.evaluate(() => [...document.querySelectorAll(".reel")].slice(1, 3).map((r) => (r.dataset.live ?? r.dataset.tint).split(" ").map(Number)));
  assert(mid.every((v, k) => v >= Math.min(a[k], b[k]) - 3 && v <= Math.max(a[k], b[k]) + 3), `no blend: ${mid} between ${a} and ${b}`);
  // The posters: the red figure (魔鬼妓女, the first scene) lights the page red when it is in the middle.
  const row = await p.evaluate(() => { const r = document.querySelector(".stage"); return { top: r.getBoundingClientRect().top + scrollY - 450, h: r.offsetHeight + 900 }; });
  let reddest = 0;
  for (let f = 0; f <= 1; f += 0.1) {
    await p.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), row.top + (row.h - 900) * f);
    await p.waitForTimeout(120);
    const [on, c] = await light();
    if (on) { const [r, g] = c.split(" ").map(Number); reddest = Math.max(reddest, r - g); }
  }
  assert(reddest > 120, `the red figure never lit the page: ${reddest}`);
  await p.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  await p.waitForTimeout(150);
  assert(!(await light())[0], "light stays after the work");
  await ctx.close();
});
await test("mouse: the page glides; among the films one turn of the wheel or one key moves exactly one film", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  await p.goto(`${BASE}/en/work`, { waitUntil: "networkidle" });
  assert(await p.evaluate(() => document.documentElement.hasAttribute("data-smooth")), "smooth scroll is off");
  await p.mouse.move(640, 450);
  await p.mouse.wheel(0, 600);
  const y1 = await p.evaluate(() => scrollY);
  await p.waitForTimeout(120);
  const y2 = await p.evaluate(() => scrollY);
  assert(y1 < 600 && y2 > y1, `no glide: ${y1} → ${y2}`);
  // Above the films, keys scroll natively.
  await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await p.waitForTimeout(300);
  await p.keyboard.press("PageDown");
  await p.waitForTimeout(800);
  assert((await p.evaluate(() => scrollY)) > 0, "PageDown does not scroll");
  const at = () => p.evaluate(() => {
    const vh = innerHeight;
    const r = [...document.querySelectorAll(".reel")].map((el) => { const b = el.getBoundingClientRect(); return Math.round(b.top + b.height / 2 - vh / 2); });
    const i = r.reduce((a, x, j) => (Math.abs(x) < Math.abs(r[a]) ? j : a), 0);
    return { i, off: r[i], active: document.querySelector(".reel[data-active]")?.dataset.title };
  });
  const rest = async (i, what) => {
    await p.waitForTimeout(1100);
    const st = await at();
    assert(st.i === i && Math.abs(st.off) <= 2, `${what}: ${JSON.stringify(st)}`);
  };
  await toReel(p, 0);
  await p.waitForTimeout(400);
  // A trackpad swipe: a burst of wheel events every 16 ms, coasting for over a second. It moves one film, not three.
  // (Sent in the page: through Playwright each event here takes ~200 ms, slower than any trackpad.)
  await p.evaluate(() => new Promise((done) => {
    let k = 0;
    const el = document.elementFromPoint(640, 450);
    const t = setInterval(() => {
      el.dispatchEvent(new WheelEvent("wheel", { deltaY: Math.max(1, 60 * Math.pow(0.93, k)), bubbles: true, cancelable: true }));
      if (++k >= 80) { clearInterval(t); done(); }
    }, 16);
  }));
  await rest(1, "a trackpad swipe");
  await p.mouse.wheel(0, -100);
  await rest(0, "a notch of the wheel up");
  await p.keyboard.press("ArrowDown");
  await rest(1, "ArrowDown");
  await p.keyboard.press("PageDown");
  await rest(2, "PageDown");
  assert((await at()).active === "Mercedes-AMG — 3D", "the film in the middle is not the one playing");
  await p.keyboard.press("PageUp");
  await rest(1, "PageUp");
  await ctx.close();
});
await test("phone: among the films the page scrolls freely with the finger, and the film in the middle plays with sound", async () => {
  const { ctx, p } = await page({ ...devices["iPhone 13"] });
  await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  await p.goto(`${BASE}/en/work`, { waitUntil: "networkidle" });
  const cdp = await ctx.newCDPSession(p);
  const swipe = async (dist) => {
    const y0 = await p.evaluate(() => scrollY);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 195, y: 500 }] });
    for (let i = 1; i <= 10; i++) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 195, y: 500 - (dist * i) / 10 }] });
      await new Promise((r) => setTimeout(r, 16));
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await p.waitForTimeout(1200);
    return (await p.evaluate(() => scrollY)) - y0;
  };
  await toReel(p, 0);
  await p.waitForFunction(() => { const v = document.querySelector(".reel[data-active] .reel__video"); return v && !v.paused; }, null, { timeout: 8000 });
  assert(await p.evaluate(() => getComputedStyle(document.documentElement).scrollSnapType === "none"), "the films still snap on a touch screen");
  // Every swipe moves the page by the finger's own distance (less the
  // browser's touch slop), never more and never back: nothing steers it.
  const moved = [];
  for (let k = 0; k < 6; k++) moved.push(Math.round(await swipe(300)));
  assert(moved.every((d) => d > 240 && d <= 300), `swipes down moved ${moved}`);
  const back = [];
  for (let k = 0; k < 3; k++) back.push(Math.round(await swipe(-200)));
  assert(back.every((d) => d < -140 && d >= -200), `swipes back moved ${back}`);
  // The film most on screen plays, with sound (the swipes were touches).
  await p.evaluate(() => document.querySelectorAll(".reel")[1].scrollIntoView({ block: "center" }));
  await p.waitForFunction(() => { const v = document.querySelector(".reel[data-active] .reel__video"); return v?.closest(".reel").dataset.title === "Ford Mustang — 3D" && !v.paused; }, null, { timeout: 4000 });
  assert((await reelState(p)).muted === false, "no sound after the swipes");
  await ctx.close();
});
await test("a reel grows into its film's page; titles rise; the next work waits at the end in its colour", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  await p.goto(`${BASE}/en/work`, { waitUntil: "networkidle" });
  await toReel(p, 0);
  await p.waitForTimeout(400);
  // The film's picture carries its name across the page change and morphs.
  await p.evaluate(() => {
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = (arg) => {
      const t = start(arg);
      t.ready.then(() => (window.__morph = [...document.getAnimations()].map((a) => a.effect?.pseudoElement).filter(Boolean).join(" "))).catch(() => {});
      return t;
    };
  });
  await p.locator(".reel[data-active] .reel__link").click();
  await p.waitForURL("**/en/work/supra");
  await p.waitForFunction(() => window.__morph, null, { timeout: 4000 }).catch(() => {});
  const morph = await p.evaluate(() => window.__morph || "");
  assert(/view-transition-group\(film-supra\)/.test(morph), `no morph of the film: ${morph}`);
  const nx = p.locator(".nextwork__card");
  assert((await nx.getAttribute("href")) === "/en/work/mustang" && (await nx.textContent()).includes("Ford Mustang"), "next work");
  await nx.scrollIntoViewIfNeeded();
  await p.waitForFunction(() => document.querySelectorAll(".nextwork .rise[data-in]").length === 1, null, { timeout: 3000 }).catch(() => {});
  assert((await p.locator(".nextwork .rise[data-in]").count()) === 1, "the next title did not rise");
  // The last word rises last.
  const last = ".nextwork .rise__mask:last-of-type .rise__word";
  await p.waitForFunction((sel) => ["none", "matrix(1, 0, 0, 1, 0, 0)"].includes(getComputedStyle(document.querySelector(sel)).transform), last, { timeout: 4000 }).catch(() => {});
  const tr = await p.evaluate((sel) => getComputedStyle(document.querySelector(sel)).transform, last);
  assert(tr === "none" || tr === "matrix(1, 0, 0, 1, 0, 0)", `title still low: ${tr}`);
  await ctx.close();
});
await test("brand: the deaa logo is in the bar and on the browser icon", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 } });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  assert((await p.locator(".dock__brand .deaa-mark__ink").count()) === 4, "no logo in the bar");
  assert((await p.locator(".dock__brand").getAttribute("aria-label")) === "DEAA — Home", "logo link label");
  const icon = await (await p.request.get(`${BASE}/en/icon.svg`)).text();
  assert(icon.includes("M11 72a27 27") && icon.includes("M249 45V99"), "icon is not the deaa logo");
  await ctx.close();
});
await test("reduced motion: no reel starts by itself, the posters stay a grid, a press plays", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  await p.goto(`${BASE}/en/work`, { waitUntil: "networkidle" });
  assert(!(await p.evaluate(() => document.documentElement.hasAttribute("data-smooth"))), "smooth scroll with reduced motion");
  await toReel(p, 0);
  await p.waitForTimeout(1200);
  assert((await reelState(p)).playing === false, "a film played by itself");
  assert((await p.evaluate(() => getComputedStyle(document.querySelector(".stage:last-child .stage__fig img")).opacity)) === "1", "with reduced motion a figure waits to come up");
  assert((await p.evaluate(() => getComputedStyle(document.querySelector(".stage__fig")).translate)) === "none", "figures move with reduced motion");
  assert((await p.locator(".burn").count()) === 0, "a burn with reduced motion");
  await p.getByRole("button", { name: "Play: Toyota Supra — 3D" }).click();
  await p.waitForFunction(() => { const v = document.querySelector(".reel[data-active] .reel__video"); return v && !v.paused; }, null, { timeout: 8000 });
  await ctx.close();
});

await test("details: stretch at the ends, rules draw themselves, the card turns by hand", async () => {
  const { ctx, p } = await page({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  // The background drifts against the mouse.
  await p.mouse.move(200, 200);
  await p.mouse.move(1300, 800, { steps: 6 });
  await p.waitForTimeout(300);
  assert(Number(await p.evaluate(() => document.querySelector(".backdrop").style.getPropertyValue("--gx"))) > 0.5, "the background does not follow the mouse");
  // At the top the page stretches a little, then springs back.
  await p.mouse.wheel(0, -200);
  await p.waitForTimeout(60);
  assert(/px/.test(await p.evaluate(() => document.getElementById("main").style.translate)), "no stretch at the top");
  await p.waitForTimeout(1300);
  assert((await p.evaluate(() => document.getElementById("main").style.translate)) === "", "did not spring back");
  // The rules on About draw themselves as they come into view.
  await p.goto(`${BASE}/en/about`, { waitUntil: "networkidle" });
  const last = ".path__item:last-child";
  assert((await p.evaluate((s) => getComputedStyle(document.querySelector(s)).backgroundSize, last)) === "0px 1px", "the rule is already drawn");
  await p.evaluate((s) => document.querySelector(s).scrollIntoView({ block: "center", behavior: "instant" }), last);
  await p.waitForTimeout(1800);
  assert((await p.evaluate((s) => getComputedStyle(document.querySelector(s)).backgroundSize, last)) === "100% 1px", "the rule did not draw");
  // The card follows a drag in 3D and lands on its back; a press turns it again.
  await p.goto(`${BASE}/en/contact`, { waitUntil: "networkidle" });
  await p.locator(".bcard-stage").scrollIntoViewIfNeeded();
  await p.waitForTimeout(400);
  const c = await p.locator(".bcard--main").boundingBox();
  const m11 = () => p.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector(".bcard__spin")).transform).m11);
  await p.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
  await p.mouse.down();
  await p.mouse.move(c.x + c.width / 2 + 120, c.y + c.height / 2 + 30, { steps: 8 });
  const during = await m11();
  assert(during < 0.8 && during > -0.8, `the card does not follow the drag: ${during}`);
  await p.mouse.move(c.x + c.width / 2 + 260, c.y + c.height / 2 + 30, { steps: 4 });
  await p.mouse.up();
  await p.waitForTimeout(1800);
  assert((await p.locator(".bcard--main").getAttribute("aria-pressed")) === "true" && (await m11()) < -0.95, "the drag did not land on the back");
  await p.locator(".bcard--main").click({ force: true });
  await p.waitForTimeout(1800);
  assert((await p.locator(".bcard--main").getAttribute("aria-pressed")) === "false" && (await m11()) > 0.95, "a press after the drag did not turn it back");
  await ctx.close();
});
await test("phone: a sideways swipe turns the card over; the next tap still turns it", async () => {
  const { ctx, p } = await page({ ...devices["iPhone 13"] });
  await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  await p.goto(`${BASE}/ar/contact`, { waitUntil: "networkidle" });
  await p.locator(".bcard-stage").scrollIntoViewIfNeeded();
  await p.waitForTimeout(400);
  const c = await p.locator(".bcard--main").boundingBox();
  const cdp = await ctx.newCDPSession(p);
  const x0 = c.x + c.width / 2;
  const y0 = c.y + c.height / 2;
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y: y0 }] });
  for (let i = 1; i <= 10; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 - i * 22, y: y0 }] });
    await new Promise((r) => setTimeout(r, 16));
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await p.waitForTimeout(1800);
  assert((await p.locator(".bcard--main").getAttribute("aria-pressed")) === "true", "a swipe did not turn the card");
  await p.locator(".bcard--main").tap({ force: true });
  await p.waitForTimeout(1800);
  assert((await p.locator(".bcard--main").getAttribute("aria-pressed")) === "false", "the tap after a swipe was lost");
  await ctx.close();
});

await test("cinema: a reel opens to the whole screen with its sound still on, the scenes bar moves through the film, Escape puts it back", async () => {
  const { ctx, p } = await page({ viewport: { width: 1400, height: 900 } });
  await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  await p.goto(`${BASE}/ar/work`, { waitUntil: "networkidle" });
  const r = p.locator(".reel").first();
  await r.scrollIntoViewIfNeeded();
  await p.waitForTimeout(1200);
  await r.locator(".reel__expand").click({ force: true });
  await p.waitForTimeout(1100);
  const st = await p.evaluate(() => {
    const d = document.querySelector("dialog.cinema");
    const v = d.querySelector(".cinema__stage video");
    return { open: d.open, video: !!v, playing: !!v && !v.paused, lock: document.documentElement.hasAttribute("data-cinema"), scenes: d.querySelectorAll(".cinema__scenes:not([hidden]) [data-at]").length };
  });
  assert(st.open && st.video && st.playing && st.lock, `cinema did not open with the film playing: ${JSON.stringify(st)}`);
  assert(st.scenes >= 2, `scenes bar has ${st.scenes} scenes`);
  const at = Number(await p.locator(".cinema__scenes:not([hidden]) [data-at]").nth(1).getAttribute("data-at"));
  await p.locator(".cinema__scenes:not([hidden]) [data-at]").nth(1).click();
  await p.waitForTimeout(300);
  const t = await p.evaluate(() => document.querySelector(".cinema__stage video").currentTime);
  assert(Math.abs(t - at) < 1.5, `scene button went to ${t}, expected ${at}`);
  await p.keyboard.press("Escape");
  // The way back is a 520 ms flight; on a busy page the whole close takes 0.8–0.9 s.
  await p.waitForFunction(() => !document.querySelector("dialog.cinema").open, null, { timeout: 2500 }).catch(() => {});
  await p.waitForTimeout(100);
  const back = await p.evaluate(() => ({ open: document.querySelector("dialog.cinema").open, inReel: !!document.querySelector(".reel .reel__screen video"), lock: document.documentElement.hasAttribute("data-cinema"), focus: document.activeElement?.classList.contains("reel__expand") }));
  assert(!back.open && back.inReel && !back.lock && back.focus, `cinema did not close cleanly: ${JSON.stringify(back)}`);
  assert(p.errors.length === 0, p.errors.join(" | "));
  await ctx.close();
});

await test("about: one paragraph of real facts, the path as a plain list of five steps; no Now, no How I work, no list under the ticker", async () => {
  for (const path of ["/en/about", "/en", "/ar/about"]) {
    const { ctx, p } = await page({ viewport: { width: 1400, height: 900 } });
    await p.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
    const r = await p.evaluate(() => {
      const a = document.querySelector(".about").closest(".panel");
      return { ps: a.querySelectorAll(".about__p").length, steps: a.querySelectorAll(".path__item").length, gone: a.querySelectorAll(".now, .now__item, .principles, .interests, .path__story, .path__stop, .about__media").length, story: a.querySelector(".path").hasAttribute("data-story"), text: a.querySelector(".about__p").textContent };
    });
    assert(r.ps === 1 && r.steps === 5 && r.gone === 0 && !r.story, `${path}: ${JSON.stringify(r)}`);
    const facts = path.startsWith("/ar") ? ["الجامعة الهاشمية", "إدارة الفنادق", "آب 2025", "أربع نجوم", "ثلاثية الأبعاد", "تطبيقاً لطلاب الجامعات", "التعلّم والتدريب"] : ["The Hashemite University", "Hotel Management", "August 2025 to October 2026", "four-star", "Geneva Hotel", "3D films and posters", "an app for university students", "learning and training"];
    for (const f of facts) assert(r.text.includes(f), `${path}: the paragraph lost "${f}"`);
    await ctx.close();
  }
});

await test("feel: one motion language, presses sink and spring back, a touch leaves a ring, sounds are off until the speaker is pressed and stay chosen", async () => {
  const { ctx, p } = await page({ viewport: { width: 1400, height: 900 } });
  await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  const tokens = await p.evaluate(() => ["--dur-fast", "--dur-mid", "--dur-slow"].map((k) => getComputedStyle(document.documentElement).getPropertyValue(k).trim()));
  assert(tokens.map((v) => parseFloat(v)).join() === "0.3,0.55,1", `motion tokens ${tokens}`);
  assert(!(await p.evaluate(() => document.documentElement.hasAttribute("data-uisound"))), "sounds were on before being asked");
  await p.evaluate(() => {
    window.__sounds = 0;
    const o = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () { window.__sounds++; return o.call(this); };
    const b = AudioContext.prototype.createBufferSource;
    AudioContext.prototype.createBufferSource = function () { window.__sounds += 100; return b.call(this); };
  });
  await p.locator(".sitefoot .navsound").click();
  assert((await p.locator(".sitefoot .navsound").getAttribute("aria-pressed")) === "true", "speaker not pressed");
  await p.waitForTimeout(200);
  await p.locator(".dock__link[data-key=about]").click();
  await p.waitForTimeout(1200);
  const n = await p.evaluate(() => window.__sounds);
  assert(n >= 1, `expected a click, got ${n}`);
  const l = await p.locator(".dock__link[data-key=work]").boundingBox();
  await p.mouse.move(l.x + 20, l.y + 10);
  await p.mouse.down();
  // Software rendering here can run at a few frames a second until the budget switches to lite.
  await p.waitForFunction(() => Number(getComputedStyle(document.querySelector(".dock__link[data-key=work]")).scale) < 0.99, null, { timeout: 3000 }).catch(() => {});
  const held = Number(await p.evaluate(() => getComputedStyle(document.querySelector(".dock__link[data-key=work]")).scale));
  await p.mouse.move(5, 5);
  await p.mouse.up();
  await p.waitForTimeout(800);
  const after = await p.evaluate(() => getComputedStyle(document.querySelector(".dock__link[data-key=work]")).scale);
  assert(held < 0.99 && (after === "1" || after === "none"), `press ${held} → ${after}`);
  await p.reload({ waitUntil: "networkidle" });
  assert(await p.evaluate(() => document.documentElement.hasAttribute("data-uisound")), "the sound choice was not kept");
  await ctx.close();
  const ph = await page({ ...devices["iPhone 13"] });
  await ph.p.goto(`${BASE}/ar`, { waitUntil: "networkidle" });
  const cdp = await ph.ctx.newCDPSession(ph.p);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 200, y: 300 }] });
  await ph.p.waitForTimeout(60);
  const ring = await ph.p.evaluate(() => document.querySelectorAll(".tap").length);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await ph.p.waitForTimeout(1200);
  const left = await ph.p.evaluate(() => document.querySelectorAll(".tap").length);
  assert(ring === 1 && left === 0, `touch ring ${ring} → ${left}`);
  await ph.ctx.close();
});

await test("instant: on a phone the home page is fetched ahead, so the bar leads back from a project without waiting for the network", async () => {
  const { ctx, p } = await page({ ...devices["iPhone 13"] });
  await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  const rsc = [];
  p.on("request", (r) => r.headers()["rsc"] && rsc.push(new URL(r.url()).pathname));
  await p.goto(`${BASE}/en/work/zoo`, { waitUntil: "networkidle" });
  await p.waitForTimeout(2500);
  assert(rsc.includes("/en"), `the home page was not fetched ahead (${rsc})`);
  const before = rsc.length;
  await p.locator(".dock__link[data-key=work]").tap();
  await p.waitForURL((u) => u.pathname === "/en" && u.hash === "#work");
  await p.waitForTimeout(300);
  assert(rsc.slice(before).filter((u) => u === "/en").length === 0, "the page was fetched again on the tap");
  await ctx.close();
});

await test("home: the deaa logo is flat and white (no 3D)", async () => {
  const { ctx, p } = await page({ viewport: { width: 1400, height: 900 } });
  await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  await p.waitForTimeout(1200);
  const s = await p.evaluate(() => {
    const l = document.querySelector(".logo3d");
    return { here: !!l, gl: l?.hasAttribute("data-gl"), flat: !!l?.querySelector(".logo3d__flat"), hidden: l?.getAttribute("aria-hidden") };
  });
  assert(s.here && s.flat && !s.gl && s.hidden === "true" && !(await p.locator(".logo3d canvas").count()), `logo ${JSON.stringify(s)}`);
  assert(p.errors.length === 0, p.errors.join(" | "));
  await ctx.close();
});

await test("performance budget: in lite mode the heavy effects (blur glass, grain) are off", async () => {
  const { ctx, p } = await page({ viewport: { width: 1400, height: 900 } });
  await ctx.addInitScript(() => { sessionStorage.setItem("deaa-intro", "1"); sessionStorage.setItem("deaa-lite", "slow"); });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  await p.waitForTimeout(800);
  const s = await p.evaluate(() => ({
    lite: document.documentElement.dataset.lite,
    blur: getComputedStyle(document.querySelector(".dock")).backdropFilter,
    gl: document.querySelector(".logo3d")?.hasAttribute("data-gl"),
  }));
  assert(s.lite === "slow" && (s.blur === "none" || s.blur === "") && !s.gl, `lite ${JSON.stringify(s)}`);
  await ctx.close();
});

await test("in-app browsers on iPhone (Instagram, Facebook, Snapchat, TikTok) start in lite mode; Safari and Android Instagram do not", async () => {
  const ios = devices["iPhone 13"].userAgent;
  const cases = [
    [ios + " Instagram 340.0.0.0 (iPhone14,5; iOS 17_5; en_US; en; scale=3.00; 1170x2532; 615000000)", "in-app"],
    [ios + " [FBAN/FBIOS;FBAV/450.0.0.0;FBBV/1]", "in-app"],
    [ios + " Snapchat/13.0.0.0 (like Safari/604.1)", "in-app"],
    [ios, undefined],
    ["Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36 Instagram 340.0.0.0 Android", undefined],
  ];
  for (const [userAgent, want] of cases) {
    const { ctx, p } = await page({ ...devices["iPhone 13"], userAgent });
    await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
    await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
    const s = await p.evaluate(() => ({ lite: document.documentElement.dataset.lite, blur: getComputedStyle(document.querySelector(".dock")).backdropFilter }));
    if (want) assert(s.lite === want && (s.blur === "none" || s.blur === ""), `${userAgent.slice(-40)}: ${JSON.stringify(s)}`);
    else assert(s.lite !== "in-app", `${userAgent.slice(-40)} should not be lite: ${JSON.stringify(s)}`);
    assert(p.errors.length === 0, p.errors.join(" | "));
    await ctx.close();
  }
});

await test("phone: the films run edge to edge; the page's glass sits 8 px from the edge", async () => {
  const { ctx, p } = await page({ ...devices["iPhone 13"] });
  await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  await p.goto(`${BASE}/en/work`, { waitUntil: "networkidle" });
  // (offset sizes: a film waiting its turn is drawn slightly smaller)
  const w = await p.evaluate(() => {
    const s = document.querySelector(".reel__screen");
    const g = document.querySelector(".panel").getBoundingClientRect();
    return { w: s.offsetWidth, h: s.offsetHeight, vw: innerWidth, vh: innerHeight, panel: g.x };
  });
  assert(Math.round(w.panel) === 8, `glass ${w.panel}px from the edge`);
  assert(Math.abs(w.w - w.vw) <= 1 && Math.abs(w.h - w.vh) <= 1, `film ${w.w}×${w.h} on a ${w.vw}×${w.vh} screen`);
  await ctx.close();
});

await test("phone: the home page is never pulled back to a film, from the heading above them or the designs below", async () => {
  const { ctx, p } = await page({ ...devices["iPhone 13"] });
  await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  const cdp = await ctx.newCDPSession(p);
  const swipe = async (dist) => {
    const y0 = await p.evaluate(() => scrollY);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 195, y: 500 }] });
    for (let i = 1; i <= 8; i++) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 195, y: 500 - (dist * i) / 8 }] });
      await new Promise((r) => setTimeout(r, 12));
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await p.waitForTimeout(1500);
    return (await p.evaluate(() => scrollY)) - y0;
  };
  // Up from the first film, out to the heading: each swipe goes further up.
  await p.evaluate(() => document.querySelector(".reel").scrollIntoView({ block: "center" }));
  await p.waitForTimeout(900);
  const up = [];
  for (let k = 0; k < 3; k++) up.push(Math.round(await swipe(-250)));
  assert(up.every((d) => d < -180), `from the first film up: ${up}`);
  // Just past the last film, among the designs: swipes back move with the finger.
  await p.evaluate(() => { const r = [...document.querySelectorAll(".reel")].pop().getBoundingClientRect(); scrollTo(0, scrollY + r.bottom + innerHeight * 0.3); });
  await p.waitForTimeout(900);
  const back = [];
  for (let k = 0; k < 3; k++) back.push(Math.round(await swipe(-120)));
  assert(back.every((d) => d < -70 && d >= -120), `among the designs, swipes back moved ${back}`);
  await ctx.close();
});

await test("phone: while the page scrolls the bar shrinks to a clear capsule (logo and the section's name), and opens again when it stops", async () => {
  for (const l of ["en", "ar"]) {
    const { ctx, p } = await page({ ...devices["iPhone 13"] });
    await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
    await p.goto(`${BASE}/${l}`, { waitUntil: "networkidle" });
    await p.evaluate(() => document.getElementById("about").scrollIntoView());
    await p.waitForTimeout(1500);
    const m = () => p.evaluate(() => {
      const d = document.querySelector(".dock");
      return { w: Math.round(d.getBoundingClientRect().width), gap: Math.round(innerHeight - d.getBoundingClientRect().bottom), links: getComputedStyle(document.querySelector(".dock__links")).opacity, now: getComputedStyle(document.querySelector(".dock__now")).display, name: document.querySelector(".dock__now").textContent, bg: getComputedStyle(d).backgroundColor };
    });
    const rest = await m();
    const go = p.evaluate(async () => { for (let i = 0; i < 50; i++) { scrollBy(0, 4); await new Promise((r) => requestAnimationFrame(r)); } });
    await p.waitForTimeout(500);
    const moving = await m();
    await go;
    await p.waitForTimeout(1400);
    const back = await m();
    assert(rest.w === 374 && rest.now === "none", `at rest ${JSON.stringify(rest)}`);
    assert(moving.w < 200 && moving.gap === 8 && moving.links === "0" && moving.now === "block" && moving.name === (l === "en" ? "About" : "نبذة"), `/${l} while scrolling ${JSON.stringify(moving)}`);
    assert(moving.bg !== rest.bg, "the glass did not clear");
    assert(back.w === 374 && back.links === "1" && back.now === "none", `/${l} after it stopped ${JSON.stringify(back)}`);
    await ctx.close();
  }
});

await test("about lists the two languages (Arabic native, English good); the CV in the page's language is the last thing on the page and downloads as a one-page PDF with clickable contact lines; its old name redirects", async () => {
  for (const [l, langs, file] of [["en", "Arabic Native|English Good", "/cv/Deaa-Alasad-CV-EN.pdf"], ["ar", "العربية اللغة الأم|الإنجليزية جيدة", "/cv/Deaa-Alasad-CV-AR.pdf"]]) {
    const { ctx, p } = await page({ ...devices["iPhone 13"] });
    await p.goto(`${BASE}/${l}`, { waitUntil: "networkidle" });
    const got = await p.locator(".langs__item").evaluateAll((els) => els.map((e) => `${e.querySelector("dt").textContent} ${e.querySelector("dd").textContent}`).join("|"));
    assert(got === langs, `/${l} languages: ${got}`);
    const a = p.locator("#contact .cvdl a[download]");
    assert((await a.getAttribute("href")) === file, `/${l} CV link`);
    const last = await p.evaluate(() => { const all = [...document.querySelectorAll("#contact *")].filter((e) => e.getBoundingClientRect().height > 0); return all.reduce((m, e) => (e.getBoundingClientRect().bottom > m.getBoundingClientRect().bottom ? e : m)).closest(".cvdl") !== null; });
    assert(last, `/${l}: the CV is not the last thing`);
    const res = await fetch(`${BASE}${file}`);
    const buf = Buffer.from(await res.arrayBuffer());
    assert(res.status === 200 && buf.subarray(0, 5).toString() === "%PDF-", `${file} → ${res.status}`);
    assert((buf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length === 1, `${file} is not one page`);
    assert(buf.length < 900_000, `${file} is ${buf.length} bytes`);
    // The contact lines open when clicked, and the earlier file name still leads here.
    const uris = [...buf.toString("latin1").matchAll(/\/URI\s*\(([^)]*)\)/g)].map((m) => m[1]);
    for (const u of ["mailto:deaa.alasad.nft@gmail.com", "https://wa.me/962781205234", "https://www.instagram.com/deaa.alasad/", `${QR_URL}/`]) assert(uris.includes(u), `${file}: no link to ${u} (${uris.join(", ")})`);
    const old = await fetch(`${BASE}/cv/DEAA-CV-${l}.pdf`, { redirect: "manual" });
    assert([301, 308].includes(old.status) && old.headers.get("location")?.endsWith(file), `old CV name → ${old.status} ${old.headers.get("location")}`);
    await ctx.close();
  }
});

await test("phone: the ticker shows the CV's skills and keeps moving, after a tap and with reduced motion too", async () => {
  for (const [l, first, motion] of [["en", "3D Design", "no-preference"], ["ar", "التصميم ثلاثي الأبعاد", "reduce"]]) {
    const { ctx, p } = await page({ ...devices["iPhone 13"], reducedMotion: motion });
    await p.goto(`${BASE}/${l}`, { waitUntil: "networkidle" });
    await p.evaluate(() => document.querySelector(".marquee").scrollIntoView({ block: "center" }));
    await p.waitForTimeout(800);
    const items = await p.locator(".marquee__row").first().locator(".marquee__item").allTextContents();
    assert(items.length === 9 && items[0].replace("✦", "") === first, `/${l} ticker: ${items}`);
    await p.locator(".marquee").tap();
    const x = () => p.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector(".marquee__track")).transform).m41);
    const a = await x();
    await p.waitForTimeout(1200);
    const b = await x();
    assert(Math.abs(b - a) > 8, `/${l} (${motion}) the ticker stood still after a tap: ${a} → ${b}`);
    await ctx.close();
  }
});

await test("SEO: every page has its own description in both languages; each project has its own share picture and JSON-LD", async () => {
  const seen = new Set();
  for (const lang of ["en", "ar"]) {
    for (const path of PAGES) {
      const html = await (await fetch(`${BASE}/${lang}${path}`)).text();
      const d = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
      assert(d && d.length > 40, `/${lang}${path} description`);
      assert(!seen.has(d), `/${lang}${path} repeats another page's description`);
      seen.add(d);
    }
    for (const slug of PROJECTS) {
      const html = await (await fetch(`${BASE}/${lang}/work/${slug}`)).text();
      const og = html.match(/property="og:image" content="([^"]+)"/)?.[1];
      assert(og && og.includes(`/${lang}/work/${slug}/opengraph-image`), `${lang}/${slug} og:image ${og}`);
      assert(!html.includes("og-image.jpg"), `${lang}/${slug} still shares the generic picture`);
      assert(html.includes('"@type":"CreativeWork"'), `${lang}/${slug} JSON-LD`);
      const img = await fetch(`${BASE}${new URL(og).pathname}${new URL(og).search}`);
      const buf = Buffer.from(await img.arrayBuffer());
      assert(img.status === 200 && img.headers.get("content-type") === "image/png", `${slug} picture ${img.status}`);
      assert(buf.readUInt32BE(16) === 1200 && buf.readUInt32BE(20) === 630, `${slug} picture is not 1200×630`);
    }
  }
});

await test("phone: titles fill the line, the bar marks the page, steps aside while the page scrolls (either way) and springs back when it stops", async () => {
  const { ctx, p } = await page({ ...devices["iPhone 13"] });
  await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  await p.goto(`${BASE}/en/work`, { waitUntil: "networkidle" });
  await p.waitForTimeout(600);
  const t = await p.evaluate(() => {
    const h = document.querySelector(".phead__title");
    return { size: parseFloat(getComputedStyle(h).fontSize), letters: h.querySelectorAll(".split__part").length, label: h.querySelector(".sr-only")?.textContent, page: document.querySelector(".dock__link[aria-current]")?.textContent };
  });
  assert(t.size > 70, `"Selected work" is only ${t.size}px`);
  assert(t.letters === "Selectedwork".length && t.label === "Selected work", `letters ${t.letters}, label ${t.label}`);
  assert(t.page === "Work", `bar marks ${t.page}`);
  const hidden = () => p.evaluate(() => document.documentElement.hasAttribute("data-barhide"));
  await p.mouse.wheel(0, 0);
  await p.evaluate(() => scrollTo(0, 300));
  await p.waitForTimeout(100);
  await p.evaluate(() => scrollTo(0, 700));
  await p.waitForTimeout(60);
  assert(await hidden(), "the bar stayed while scrolling down");
  await p.waitForTimeout(900);
  assert(!(await hidden()), "the bar did not come back once the page stopped");
  await p.evaluate(() => scrollTo(0, 640));
  await p.waitForTimeout(20);
  await p.evaluate(() => scrollTo(0, 560));
  await p.waitForTimeout(60);
  assert(await hidden(), "the bar stayed while scrolling up");
  await p.waitForTimeout(900);
  assert(!(await hidden()), "the bar did not come back after scrolling up");
  // Arabic: words are never split into letters (they join).
  await p.goto(`${BASE}/ar/about`, { waitUntil: "networkidle" });
  const ar = await p.evaluate(() => [...document.querySelectorAll(".phead__title .split__part")].map((e) => e.textContent));
  assert(ar.length > 0 && ar.every((w) => w.length > 1), `Arabic title split into ${JSON.stringify(ar)}`);
  await ctx.close();
});

await test("home: the designs themselves slide past sideways as the page scrolls, all the same square, and the page takes the colour of the one in the middle", async () => {
  for (const [opt, path] of [[{ ...devices["iPhone 13"] }, "/en"], [{ viewport: { width: 1440, height: 900 } }, "/ar"]]) {
    const { ctx, p } = await page(opt);
    await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
    await p.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
    // Come near the row first: its prints load as it approaches, and it measures itself then.
    await p.evaluate(() => document.querySelector("#work .hscroll").scrollIntoView());
    await p.waitForTimeout(2500);
    const g = await p.evaluate(() => { const h = document.querySelector("#work .hscroll"); return { top: scrollY + h.getBoundingClientRect().top, span: h.offsetHeight - innerHeight, n: h.querySelectorAll("img").length }; });
    assert(g.n >= 5 && g.span > 300, `${path}: ${JSON.stringify(g)}`);
    // Kept simple on the home page: no "Posters" label, no row / grid switch.
    assert((await p.locator("#work .pview, #work #posters-title").count()) === 0, `${path}: the switch or the label is back`);
    const seen = [];
    for (const f of [0.05, 0.5, 0.95]) {
      await p.evaluate((y) => scrollTo(0, y), g.top + g.span * f);
      await p.waitForTimeout(1600);
      seen.push(await p.evaluate(() => ({ x: Math.round(new DOMMatrix(getComputedStyle(document.querySelector("#work .hscroll__track")).transform).m41), amb: document.documentElement.style.getPropertyValue("--amb") })));
    }
    const xs = seen.map((v) => Math.abs(v.x));
    assert(xs[0] < xs[1] && xs[1] < xs[2], `${path}: the row did not slide ${JSON.stringify(seen)}`);
    assert(new Set(seen.map((v) => v.amb)).size > 1, `${path}: the colour stayed ${JSON.stringify(seen)}`);
    // And what follows the row comes up under it as it ends (no half screen of nothing).
    await p.evaluate((y) => scrollTo(0, y), g.top + g.span + 5);
    await p.waitForTimeout(1200);
    const gap = await p.evaluate(() => {
      const lis = [...document.querySelectorAll("#work .hscroll__track > li")];
      const note = document.querySelector("#work .hscroll").parentElement.querySelector(".block__note");
      return note.getBoundingClientRect().top - Math.max(...lis.map((l) => l.getBoundingClientRect().bottom));
    });
    assert(gap > 20 && gap < 120, `${path}: ${Math.round(gap)}px of nothing after the row`);
    const sizes = await p.evaluate(() => [...document.querySelectorAll("#work .hscroll img")].map((i) => [i.clientWidth, i.clientHeight, getComputedStyle(i).objectFit]));
    assert(sizes.every(([w, h, f]) => w === sizes[0][0] && h === w && f === "cover"), `${path}: not all the same square ${JSON.stringify(sizes)}`);
    await ctx.close();
  }
});

await test("about: the station of the Path in the middle of the screen stands forward as the page scrolls, and the one under the mouse instead", async () => {
  for (const [opt, path] of [[{ ...devices["iPhone 13"] }, "/ar/about"], [{ viewport: { width: 1440, height: 900 } }, "/en"]]) {
    const { ctx, p } = await page(opt);
    await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
    await p.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
    const seen = [];
    for (const k of [1, 3, 5]) {
      await p.evaluate((k) => document.querySelector(`.path__item:nth-child(${k})`).scrollIntoView({ block: "center" }), k);
      await p.waitForTimeout(700);
      seen.push(await p.evaluate(() => [...document.querySelectorAll(".path__item")].findIndex((e) => e.hasAttribute("data-lift")) + 1));
    }
    assert(seen.join() === "1,3,5", `${path}: lifted ${seen}`);
    const card = await p.evaluate(() => {
      const it = document.querySelector(".path__item[data-lift]");
      const panel = it.closest(".panel").getBoundingClientRect();
      const r = it.getBoundingClientRect();
      return { op: getComputedStyle(it, "::after").opacity, inside: r.left >= panel.left - 1 && r.right <= panel.right + 1 };
    });
    assert(Math.round(+card.op) === 1 && card.inside, `${path}: ${JSON.stringify(card)}`);
    if (!opt.isMobile) {
      await p.hover(".path__item:nth-child(4) h3");
      await p.waitForTimeout(500);
      const ops = await p.evaluate(() => [...document.querySelectorAll(".path__item")].map((e) => Math.round(+getComputedStyle(e, "::after").opacity)).join());
      assert(ops === "0,0,0,1,0", `${path}: under the mouse ${ops}`);
    }
    await ctx.close();
  }
});

await test("a work's own colour runs through its page", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 800 } });
  await p.goto(`${BASE}/en/work/horns`, { waitUntil: "networkidle" });
  const c = await p.evaluate(() => [getComputedStyle(document.querySelector(".facts dt")).color, getComputedStyle(document.querySelector("article .eyebrow__dot")).backgroundColor]);
  for (const col of c) {
    // rgb(…) in 0–255, or color(srgb …) in 0–1
    const k = col.startsWith("color(") ? 255 : 1;
    const [r, g, b] = col.replace(/^color\(srgb/, "").match(/[\d.]+/g).map((n) => Number(n) * k);
    assert(r > g + 40 && r > b + 40, `not the work's red: ${col}`);
  }
  await ctx.close();
});

await test("scenes: the whole piece in a close look, with pinch zoom, Esc and focus back", async () => {
  const { ctx, p } = await page({ ...devices["iPhone 13"] });
  await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  await p.goto(`${BASE}/en/work`, { waitUntil: "networkidle" });
  await p.evaluate(() => document.querySelector(".stage__zoom").scrollIntoView({ block: "center" }));
  await p.tap(".stage__zoom");
  await p.waitForSelector(".zoomer[data-open]");
  const z = await p.evaluate(() => { const i = document.querySelector(".zoomer__img"); return [i.getAttribute("src"), document.activeElement.className, document.documentElement.style.overflow, document.querySelectorAll(".zoomer").length]; });
  assert(z[0].endsWith("/poster.jpg") && z[1].includes("zoomer__close") && z[2] === "hidden" && z[3] === 1, `viewer ${JSON.stringify(z)}`);
  const cdp = await ctx.newCDPSession(p);
  const tp = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map((q, i) => ({ x: q[0], y: q[1], id: i })) });
  await tp("touchStart", [[170, 400], [220, 450]]);
  for (let i = 1; i <= 6; i++) await tp("touchMove", [[170 - i * 10, 400 - i * 10], [220 + i * 10, 450 + i * 10]]);
  await tp("touchEnd", []);
  const sc = await p.evaluate(() => Number(document.querySelector(".zoomer__img").style.transform.match(/scale\(([\d.]+)\)/)?.[1]));
  assert(sc > 2, `pinch zoomed only to ${sc}`);
  await p.keyboard.press("Escape");
  await p.waitForTimeout(400);
  const after = await p.evaluate(() => [!!document.querySelector(".zoomer"), document.activeElement?.className, document.documentElement.style.overflow]);
  assert(!after[0] && after[1].includes("stage__zoom") && after[2] === "", `closing ${JSON.stringify(after)}`);
  await ctx.close();
});

await test("work: one featured piece takes the phone's screen, edge to edge, sharp, and leads to its page", async () => {
  const { ctx, p } = await page({ ...devices["iPhone 13"], reducedMotion: "reduce" });
  await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  for (const l of ["ar", "en"]) {
    await p.goto(`${BASE}/${l}/work`, { waitUntil: "networkidle" });
    const f = await p.evaluate(() => {
      const a = document.querySelector(".featured__link"), r = a.getBoundingClientRect(), panel = document.querySelector(".panel").getBoundingClientRect();
      const i = a.querySelector("img");
      return { href: a.getAttribute("href"), h: r.height / innerHeight, edge: Math.abs(r.left - panel.left) + Math.abs(r.right - panel.right), w: Number(new URL(i.currentSrc, location.href).searchParams.get("w")), whole: !i.currentSrc.includes("/_next/image") && i.naturalWidth > 0 /* no optimizer (Cloudflare): the original file, as sharp as it comes */, dpr: devicePixelRatio, title: a.querySelector(".featured__title").textContent, sw: document.documentElement.scrollWidth };
    });
    assert(f.href === `/${l}/work/rwb` && f.h > 0.75 && f.edge <= 2 && (f.whole || f.w >= Math.min(1440, f.h * 844 * f.dpr * 0.9)) && f.title && f.sw === 390, `${l} ${JSON.stringify(f)}`);
  }
  await ctx.close();
});

await test("work: seven figures stand in their own scenes (a name behind only in Chinese characters), lit in their colour, labels on screen, the whole piece one tap away", async () => {
  const { ctx, p } = await page({ ...devices["iPhone 13"] });
  await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  for (const l of ["en", "ar"]) {
    await p.goto(`${BASE}/${l}/work`, { waitUntil: "networkidle" });
    const want = { zoo: "120 176 184", masked: "110 150 160", "red-eyes": "232 44 20", "two-heads": "212 170 70" };
    for (const [slug, tint] of Object.entries(want)) {
      await p.evaluate((slug) => { const s = [...document.querySelectorAll(".stage")].find((x) => x.querySelector(`a[href$="/${slug}"]`)); const f = s.querySelector(".stage__fig").getBoundingClientRect(); scrollTo({ top: f.top + scrollY + f.height / 2 - innerHeight / 2, behavior: "instant" }); }, slug);
      await p.waitForTimeout(1400);
      const r = await p.evaluate((slug) => {
        const s = [...document.querySelectorAll(".stage")].find((x) => x.querySelector(`a[href$="/${slug}"]`));
        const img = s.querySelector(".stage__fig img");
        const marks = [...s.querySelectorAll(".stage__mark span")].map((m) => m.getBoundingClientRect()).map((b) => [Math.round(b.left), Math.round(b.right)]);
        return { word: s.querySelector(".stage__word")?.textContent ?? "", amb: document.documentElement.style.getPropertyValue("--amb"), cut: img.currentSrc.includes("cutout"), in: s.hasAttribute("data-in"), marks, vw: innerWidth, zoom: s.querySelector(".stage__zoom").dataset.zoom, sw: document.documentElement.scrollWidth };
      }, slug);
      assert((slug === "masked" ? r.word === "蒙面的" : r.word === "") && r.amb === tint && r.cut && r.in && r.marks.length >= 2 && r.marks.every(([a, b]) => a >= 4 && b <= r.vw - 4) && r.zoom === `/assets/projects/${slug}/poster.jpg` && r.sw === 390, `${l} ${slug} ${JSON.stringify(r)}`);
    }
  }
  await p.locator(".stage__zoom").first().tap();
  await p.waitForSelector(".zoomer[data-open]");
  assert((await p.evaluate(() => document.querySelector(".zoomer__img").getAttribute("src"))).endsWith("/poster.jpg"), "the zoom shows the whole piece");
  await ctx.close();
});

await test("scenes: figures lag behind the page, labels draw from their dot, light leans with the tilt, the car's lamps glow", async () => {
  const { ctx, p } = await page({ ...devices["iPhone 13"], permissions: ["accelerometer", "gyroscope", "magnetometer"] });
  await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  await p.goto(`${BASE}/en/work`, { waitUntil: "networkidle" });
  // The car opening the page: two lamps breathing and a sheen over its shape, on the picture.
  const g = await p.evaluate(() => { const s = document.querySelector(".featured .glints"); return s && [s.querySelectorAll(".glints__lamp").length, document.getAnimations().filter((a) => a.animationName === "lamp" || a.animationName === "sheen").length, s.querySelector("mask image").getAttribute("href")]; });
  assert(g && g[0] === 2 && g[1] === 3 && g[2].endsWith("car-mask.webp"), `glints ${JSON.stringify(g)}`);
  const fig = () => p.evaluate(() => { const f = document.querySelectorAll(".stage__fig")[1]; return [Number(getComputedStyle(f).translate.split(" ")[1]?.replace("px", "") || 0), f.closest(".stage").style.getPropertyValue("--par")]; });
  await p.evaluate(() => { const s = document.querySelectorAll(".stage")[1]; scrollTo({ top: s.getBoundingClientRect().top + scrollY - innerHeight * 0.6, behavior: "instant" }); });
  await p.waitForTimeout(500);
  const a = await fig();
  await p.evaluate(() => { const s = document.querySelectorAll(".stage")[1]; scrollTo({ top: s.getBoundingClientRect().top + scrollY + innerHeight * 0.3, behavior: "instant" }); });
  await p.waitForTimeout(1800);
  const b = await fig();
  assert(a[1] !== "" && b[1] !== "" && Number(a[1]) > Number(b[1]) && b[0] > a[0], `no depth: ${JSON.stringify([a, b])}`);
  // Each label: the dot, then the line drawn out, then the tag.
  const m = await p.evaluate(() => { const i = document.querySelectorAll(".stage")[1].querySelector(".stage__mark i"); return [getComputedStyle(i, "::before").transform, getComputedStyle(i, "::after").transform, getComputedStyle(i.nextElementSibling).opacity]; });
  assert(m[0] === "none" && m[1] === "none" && m[2] === "1", `labels ${JSON.stringify(m)}`);
  // Tilting the phone moves the light (the phone asks for leave once, on the first tap on a scene).
  await p.locator(".stage__summary").nth(1).tap();
  await p.waitForTimeout(300);
  await p.evaluate(() => dispatchEvent(Object.assign(new Event("deviceorientation"), { gamma: 24, beta: 45 })));
  await p.waitForTimeout(900);
  const lx = Number(await p.evaluate(() => document.querySelector(".stages").style.getPropertyValue("--lx")));
  assert(lx > 0.5, `the light did not lean: ${lx}`);
  // Into a work's page the figure carries over (the same view-transition name as its picture there).
  await p.locator(".stage__title a").nth(1).click();
  await p.waitForURL("**/en/work/horns");
  await ctx.close();
});

await test("home: age, height and weight count up, no figures under the first screen; the light behind the portrait follows the mouse", async () => {
  const { ctx, p } = await page({ viewport: { width: 1440, height: 1300 } });
  await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  for (const l of ["en", "ar"]) {
    await p.goto(`${BASE}/${l}`, { waitUntil: "networkidle" });
    await p.waitForFunction(() => [...document.querySelectorAll(".stat__num")].map((n) => n.dataset.value).join() === "23,183,60", null, { timeout: 9000 });
    assert((await p.locator(".hwork, .hworks").count()) === 0, "figures on home");
  }
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  // The light behind the portrait leans with the mouse.
  const glow = () => p.evaluate(() => getComputedStyle(document.querySelector(".home__portrait"), "::before").backgroundImage.match(/at ([\d.]+)%/)[1]);
  await p.mouse.move(150, 150, { steps: 6 }); await p.waitForTimeout(1200);
  const g1 = Number(await glow());
  await p.mouse.move(1300, 800, { steps: 6 }); await p.waitForTimeout(1200);
  const g2 = Number(await glow());
  assert(g2 > g1 + 20, `the portrait light did not follow: ${g1} → ${g2}`);
  await ctx.close();
});

await test("laptop: a trackpad swipe that comes into the films lands on the first one, then one swipe moves one film; the bar steps aside on every page", async () => {
  const { ctx, p } = await page({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  await p.goto(`${BASE}/en/work`, { waitUntil: "networkidle" });
  await p.mouse.move(720, 450);
  const at = () => p.evaluate(() => { const rs = [...document.querySelectorAll(".reel")]; const o = (x) => x.getBoundingClientRect().top + x.offsetHeight / 2 - innerHeight / 2; const i = rs.reduce((a, el, j) => (Math.abs(o(el)) < Math.abs(o(rs[a])) ? j : a), 0); return [i, Math.round(o(rs[i]))]; });
  // Fine, fractional steps that build up and coast, as a trackpad sends them; what nobody stops, the page scrolls.
  const swipe = () => p.evaluate(() => new Promise((done) => {
    let k = 0;
    const t = setInterval(() => {
      const v = k < 8 ? (30 * (k + 1)) / 8 : 30 * Math.pow(0.94, k - 8);
      const ev = new WheelEvent("wheel", { deltaY: Math.max(0.5, v) + 0.25, bubbles: true, cancelable: true });
      if (document.elementFromPoint(720, 450).dispatchEvent(ev)) scrollBy(0, ev.deltaY);
      if (++k >= 70) { clearInterval(t); done(); }
    }, 16);
  }));
  const seen = [];
  for (let s = 0; s < 5; s++) {
    await swipe();
    await p.waitForTimeout(1300);
    seen.push(await at());
  }
  // The first two swipes only scroll down to the films (the page's own scrolling); then one film each.
  const films = seen.filter(([, off]) => Math.abs(off) <= 2).map(([i]) => i);
  assert(films.join() === "0,1,2", `films ${JSON.stringify(seen)}`);
  await ctx.close();
  const ph = await page({ ...devices["iPhone 13"] });
  await ph.ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
  await ph.p.goto(`${BASE}/ar`, { waitUntil: "networkidle" });
  // While the page moves the bar is away; once it stops, the bar is back.
  let away = false;
  for (let i = 0; i < 6; i++) { await ph.p.mouse.wheel(0, 150); await ph.p.waitForTimeout(60); away ||= await ph.p.evaluate(() => document.documentElement.hasAttribute("data-barhide")); }
  assert(away, "the bar stayed on the home page");
  await ph.p.waitForTimeout(900);
  assert(!(await ph.p.evaluate(() => document.documentElement.hasAttribute("data-barhide"))), "the bar did not come back once the page stopped");
  await ph.p.goto(`${BASE}/ar/about`, { waitUntil: "networkidle" });
  // While the page moves the bar is away; once it stops, the bar is back.
  away = false;
  for (let i = 0; i < 6; i++) { await ph.p.mouse.wheel(0, 150); await ph.p.waitForTimeout(60); away ||= await ph.p.evaluate(() => document.documentElement.hasAttribute("data-barhide")); }
  assert(away, "the bar no longer steps aside on other pages");
  await ph.p.waitForTimeout(900);
  assert(!(await ph.p.evaluate(() => document.documentElement.hasAttribute("data-barhide"))), "the bar did not come back once the page stopped");
  await ph.ctx.close();
});

await test("phone: DEAA is one still word inside its panel (no letters that can drift, as they did in Safari)", async () => {
  for (const l of ["en", "ar"]) {
    const { ctx, p } = await page({ ...devices["iPhone 13"] });
    await p.goto(`${BASE}/${l}`, { waitUntil: "networkidle" });
    await p.evaluate(() => document.querySelector(".home__brand").scrollIntoView({ block: "center", behavior: "instant" }));
    const m = await p.evaluate(() => {
      const mark = document.querySelector(".home__mark");
      const r = mark.getBoundingClientRect();
      const panel = mark.closest(".home__info").getBoundingClientRect();
      return { parts: mark.querySelectorAll(".split__part").length, text: mark.textContent, inside: r.left >= panel.left && r.right <= panel.right };
    });
    assert(m.parts === 0 && m.text === "DEAA" && m.inside, `${l} ${JSON.stringify(m)}`);
    await ctx.close();
  }
});

await test("404: the deaa logo between the fours, with the ways back", async () => {
  const { ctx, p } = await page({ ...devices["iPhone 13"] });
  await ctx.addInitScript(() => { sessionStorage.setItem("deaa-intro", "1"); localStorage.setItem("deaa-perf", "full"); });
  await p.goto(`${BASE}/ar/nothing-here`, { waitUntil: "networkidle" });
  const n = await p.evaluate(() => [document.querySelectorAll(".notfound__four").length, !!document.querySelector(".notfound .logo3d"), [...document.querySelectorAll(".notfound__links a")].map((a) => a.getAttribute("href"))]);
  assert(n[0] === 2 && n[1] && n[2].join() === "/ar,/ar/work", `404 ${JSON.stringify(n)}`);
  await ctx.close();
});

await browser.close();
console.log(`\n${passed} passed, ${failures.length} failed${failures.length ? ": " + failures.join("; ") : ""}\n`);
process.exit(failures.length ? 1 : 0);
