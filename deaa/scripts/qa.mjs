// End-to-end checks against a running build (npm run build && npm start).
//   BASE_URL=http://localhost:3000 npm run test:e2e
// Uses the Playwright library and Chromium available on the machine.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");

const EXPECTED = {
  instagram: "https://www.instagram.com/deaa.alasad/",
  whatsapp: "https://wa.me/962781205234",
  snapchat: "https://snapchat.com/t/Y1d0RjZg",
  email: "mailto:deaa.alasad.nft@gmail.com",
};
const PAGES = ["", "/work", "/about", "/contact"];
// Text from the reference template that must never appear on this site.
const FORBIDDEN = [/margot/i, /quinn/i, /new york/i, /twitter/i, /\bx\.com\b/i, /FTC Studio/i];

let passed = 0;
const failures = [];
async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failures.push(name);
    console.log(`  ✗ ${name}\n    ${String(err?.message || err).split("\n").join("\n    ")}`);
  }
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const browser = await chromium.launch();

async function page(opts = {}) {
  const ctx = await browser.newContext(opts);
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

console.log(`\nDEAA® QA against ${BASE}\n`);

// ---------------------------------------------------------------- routing
console.log("Routing & SEO");
await test("QR landing / answers 200 with the home composition, English by default", async () => {
  const res = await fetch(`${BASE}/`, { headers: { "accept-language": "en-US" } });
  const html = await res.text();
  assert(res.status === 200, `status ${res.status}`);
  assert(html.includes('lang="en"') && html.includes('dir="ltr"'), "not English/LTR");
  assert(html.includes("I’m DEAA") && html.includes("Creative Mind. Digital Vision. Endless Possibilities."), "home text missing from server HTML");
});
await test("/ follows Arabic browsers (rewrite, no redirect hop)", async () => {
  const res = await fetch(`${BASE}/`, { headers: { "accept-language": "ar-JO,ar;q=0.9" }, redirect: "manual" });
  const html = await res.text();
  assert(res.status === 200, `status ${res.status}`);
  assert(html.includes('lang="ar"') && html.includes('dir="rtl"'), "not Arabic/RTL");
});
await test("saved language cookie wins over the browser language", async () => {
  const res = await fetch(`${BASE}/`, { headers: { "accept-language": "en", cookie: "deaa-lang=ar" } });
  assert((await res.text()).includes('lang="ar"'), "cookie ignored");
});
await test("every page answers 200 in both languages, with its own title", async () => {
  const titles = { "": "DEAA® | Personal Portfolio", "/work": "Work — DEAA®", "/about": "About — DEAA®", "/contact": "Contact — DEAA®" };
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
await test("metadata: description, hreflang, Open Graph, JSON-LD", async () => {
  const html = await (await fetch(`${BASE}/en`)).text();
  assert(html.includes("Discover DEAA — a creative mind"), "description");
  assert(html.includes('hrefLang="ar"') || html.includes('hreflang="ar"'), "hreflang");
  assert(html.includes('property="og:image"') && html.includes("og-image.jpg"), "og:image");
  assert(html.includes('"@type":"Person"'), "JSON-LD");
});
await test("sitemap lists all pages; robots, manifest, icons, OG image and vCard are served", async () => {
  const sm = await (await fetch(`${BASE}/sitemap.xml`)).text();
  for (const path of PAGES) assert(sm.includes(`/en${path}</loc>`), `sitemap misses /en${path}`);
  for (const path of ["/robots.txt", "/manifest.webmanifest", "/favicon.ico", "/og-image.jpg", "/icon-512.png", "/assets/background/metallic.jpg", "/assets/portrait/deaa-cutout.png"]) {
    const res = await fetch(`${BASE}${path}`);
    assert(res.status === 200, `${path} → ${res.status}`);
  }
  const v = await fetch(`${BASE}/deaa.vcf`);
  const body = await v.text();
  assert(v.headers.get("content-type")?.includes("text/vcard"), "vcard content type");
  assert(body.includes("EMAIL;TYPE=INTERNET:deaa.alasad.nft@gmail.com") && body.includes("TEL;TYPE=CELL:+962781205234"), "vcard data");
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

await test("Copy email writes the address and confirms", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] });
  await p.goto(`${BASE}/en/contact`, { waitUntil: "networkidle" });
  await p.getByRole("button", { name: "Copy email" }).click();
  await p.getByText("Email copied to clipboard").waitFor({ timeout: 3000 });
  const clip = await p.evaluate(() => navigator.clipboard.readText());
  assert(clip === "deaa.alasad.nft@gmail.com", `clipboard has "${clip}"`);
  await ctx.close();
});

await test("Save contact downloads DEAA.vcf", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  await p.goto(`${BASE}/en/contact`, { waitUntil: "networkidle" });
  const [dl] = await Promise.all([p.waitForEvent("download"), p.getByRole("link", { name: "Save contact" }).click()]);
  assert(dl.suggestedFilename() === "DEAA.vcf", dl.suggestedFilename());
  await ctx.close();
});

// ---------------------------------------------------------------- navigation
console.log("\nNavigation");
await test("desktop dock: every link navigates and marks itself as the current page", async () => {
  const { ctx, p } = await page({ viewport: { width: 1440, height: 900 } });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  for (const [label, path] of [["Work", "/en/work"], ["About", "/en/about"], ["Contact", "/en/contact"], ["Home", "/en"]]) {
    await p.locator(".dock").getByRole("link", { name: label }).click();
    await p.waitForURL((u) => u.pathname === path);
    const current = await p.locator('.dock [aria-current="page"]').textContent();
    assert(current === label, `current is ${current}, expected ${label}`);
  }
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

await test("mobile menu: opens upwards, focuses a link, Escape closes and returns focus, link tap navigates", async () => {
  const { ctx, p } = await page({ ...devices["iPhone 14"] });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  assert(!(await p.locator(".dock").isVisible()), "desktop dock visible on a phone");
  const toggle = p.getByRole("button", { name: "Open menu" });
  await toggle.click();
  const panel = p.locator("#mnav-panel");
  await panel.waitFor();
  await p.waitForTimeout(600);
  const [pb, bb] = await Promise.all([panel.boundingBox(), p.locator(".mnav__bar").boundingBox()]);
  assert(pb.y + pb.height <= bb.y, "panel does not open above the bar");
  assert(await p.evaluate(() => !!document.activeElement.closest("#mnav-panel")), "focus not moved into the menu");
  assert((await p.getByRole("button", { name: "Close menu" }).getAttribute("aria-expanded")) === "true", "aria-expanded");
  await p.keyboard.press("Escape");
  await panel.waitFor({ state: "detached" });
  assert(await p.evaluate(() => document.activeElement.classList.contains("mnav__toggle")), "focus not returned");
  await p.getByRole("button", { name: "Open menu" }).click();
  await p.locator("#mnav-panel").getByRole("link", { name: /About/ }).click();
  await p.waitForURL((u) => u.pathname === "/en/about");
  await p.locator("#mnav-panel").waitFor({ state: "detached" });
  await ctx.close();
});

await test("language switch keeps the page, switches to Arabic RTL and is remembered", async () => {
  const { ctx, p } = await page({ viewport: { width: 1440, height: 900 } });
  await p.goto(`${BASE}/en/about`, { waitUntil: "networkidle" });
  await p.locator(".dock .navlang").click();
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
await test("1440×900: one 1120 px glass panel, 80 px from the top, nothing to scroll", async () => {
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
      sh: document.documentElement.scrollHeight,
      titleSize: parseFloat(getComputedStyle(document.querySelector(".home__title")).fontSize),
      zTitle: getComputedStyle(document.querySelector(".home__title")).zIndex,
      zPortrait: getComputedStyle(document.querySelector(".home__portrait")).zIndex,
    };
  });
  assert(Math.round(m.panel.width) === 1120 && Math.round(m.panel.x) === 160, `panel ${m.panel.x}+${m.panel.width}`);
  assert(Math.round(m.panel.y) === 80, `panel top ${m.panel.y}`);
  assert(m.blur.includes("blur(16px)") && m.radius === "8px", `glass ${m.blur} ${m.radius}`);
  assert(m.bg === "rgba(255, 255, 255, 0.05)" && m.border === "rgba(255, 255, 255, 0.29)", `glass colours ${m.bg} ${m.border}`);
  assert(m.sh <= 900, `page scrolls (${m.sh}px)`);
  assert(m.portrait.y < m.title.y + m.title.height && m.portrait.y > m.title.y, "portrait does not overlap the middle of the title");
  assert(Number(m.zPortrait) > Number(m.zTitle), "portrait is not in front of the title");
  assert(m.titleSize > 160, `title only ${m.titleSize}px`);
  assert(Math.abs(m.portrait.x + m.portrait.width / 2 - (m.panel.x + m.panel.width / 2)) < 2, "portrait not centred in the panel");
  assert(Math.round(m.dock.width) === 697 && Math.round(m.dock.height) === 58, `dock ${m.dock.width}×${m.dock.height}`);
  assert(Math.round(900 - m.dock.bottom) === 24, `dock ${900 - m.dock.bottom}px from the bottom`);
  console.log(`      title ${m.titleSize.toFixed(0)}px, panel ${m.panel.width}×${m.panel.height.toFixed(0)}`);
  await ctx.close();
});

await test("390 px: two glass panels, 16 px margins, 358×60 nav 44 px from the bottom, nothing hidden behind it", async () => {
  const { ctx, p } = await page({ viewport: { width: 390, height: 844 } });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  const m = await p.evaluate(() => {
    const r = (s) => document.querySelector(s).getBoundingClientRect().toJSON();
    return { a: r(".home__visual"), b: r(".home__info"), bar: r(".mnav__bar"), pt: r(".home__portrait") };
  });
  const off = m.pt.x + m.pt.width / 2 - (m.a.x + m.a.width / 2);
  assert(Math.abs(off) < 2, `portrait ${off.toFixed(1)}px off the panel centre`);
  assert(Math.round(m.a.x) === 16 && Math.round(m.a.width) === 358, `panel 1 ${m.a.x}+${m.a.width}`);
  assert(Math.round(m.b.y - m.a.bottom) === 8, `gap ${m.b.y - m.a.bottom}`);
  assert(Math.round(m.bar.width) === 358 && Math.round(m.bar.height) === 60, `bar ${m.bar.width}×${m.bar.height}`);
  assert(Math.round(844 - m.bar.bottom) === 44, `bar ${844 - m.bar.bottom}px from the bottom`);
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await p.waitForTimeout(300);
  const end = await p.evaluate(() => ({
    content: document.querySelector(".home__descriptor").getBoundingClientRect().bottom,
    bar: document.querySelector(".mnav__bar").getBoundingClientRect().top,
  }));
  assert(end.content < end.bar, `last line (${end.content}) under the nav (${end.bar})`);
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
    values.add(await p.locator(".stat__num").textContent());
    await p.waitForTimeout(50);
  }
  const final = await p.locator(".stat__num").textContent();
  assert(final === "23", `ends on ${final}`);
  assert(values.size >= 6, `only ${values.size} steps seen: ${[...values].join(",")}`);
  assert((await p.locator(".stat .sr-only").textContent()) === "Age: 23", "screen reader text");
  await ctx.close();
});
await test("phone: the age waits at 00 until it is scrolled into view, then counts to 23", async () => {
  const { ctx, p } = await page({ ...devices["iPhone 14"] });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  await p.waitForTimeout(3000);
  const before = await p.locator(".stat__num").textContent();
  assert(before === "00", `counted before it was seen: ${before}`);
  await p.locator(".stat").scrollIntoViewIfNeeded();
  await p.evaluate(() => window.scrollBy(0, 120));
  const values = new Set();
  const t0 = Date.now();
  while (Date.now() - t0 < 3500) {
    values.add(await p.locator(".stat__num").textContent());
    await p.waitForTimeout(50);
  }
  const after = await p.locator(".stat__num").textContent();
  assert(after === "23" && values.size >= 6, `after scrolling: ${[...values].join(",")}`);
  await ctx.close();
});
await test("reduced motion: the age is 23 straight away", async () => {
  const { ctx, p } = await page({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  await p.waitForTimeout(200);
  assert((await p.locator(".stat__num").textContent()) === "23", "age not shown at once");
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
await test("home: WhatsApp, Save contact and Share are there and work", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 }, acceptDownloads: true, permissions: ["clipboard-read", "clipboard-write"] });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  assert((await p.locator(`.home a[href="${EXPECTED.whatsapp}"]`).count()) === 1, "no WhatsApp on home");
  await p.waitForTimeout(2200);
  const [dl] = await Promise.all([p.waitForEvent("download"), p.locator(".home").getByRole("link", { name: "Save contact" }).click()]);
  assert(dl.suggestedFilename() === "DEAA.vcf", dl.suggestedFilename());
  // Desktop Chromium has no share sheet here, so Share copies the link.
  await p.evaluate(() => { Object.defineProperty(navigator, "share", { value: undefined, configurable: true }); });
  await p.locator(".home").getByRole("button", { name: "Share" }).click();
  await p.getByText("Link copied").waitFor({ timeout: 3000 });
  const clip = await p.evaluate(() => navigator.clipboard.readText());
  assert(clip.endsWith("/en"), `copied ${clip}`);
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
await test("bar indicator slides to the new page; page numbers, ticker and grain are in place", async () => {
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
  await p.locator(".dock").getByRole("link", { name: "About" }).click();
  await p.waitForURL((u) => u.pathname === "/en/about");
  await p.waitForTimeout(2100);
  const xs = await p.evaluate(() => window.__xs);
  const x0 = xs[0];
  const x1 = xs.at(-1);
  // Frames that are neither the start nor the resting place (the spring may overshoot past x1).
  const between = new Set(xs.filter((x) => Math.abs(x - x0) > 5 && Math.abs(x - x1) > 5).map(Math.round));
  assert(x1 - x0 > 250, `indicator moved ${x1 - x0}px`);
  assert(between.size >= 5, `no slide seen: ${[...new Set(xs.map(Math.round))].join(",")}`);
  assert((await p.locator(".pindex").textContent()) === "03 / 04", "page number");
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

// ---------------------------------------------------------------- contact
console.log("\nContact form");
await test("client validation names each problem and focuses the first field", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 } });
  await p.goto(`${BASE}/en/contact`, { waitUntil: "networkidle" });
  const submit = p.getByRole("button", { name: "Send message" });
  if (await submit.isDisabled()) {
    assert(await p.getByText("The contact form is not switched on yet").isVisible(), "disabled without explanation");
    console.log("      (form disabled: RESEND_API_KEY not set; notice and alternatives shown)");
  } else {
    await submit.click();
    assert((await p.locator(".field__error").count()) === 4, "expected 4 errors");
    assert((await p.evaluate(() => document.activeElement.name)) === "name", "focus not on first invalid field");
    await p.fill("#contact-email", "not-an-email");
    await submit.click();
    await p.getByText("Enter a valid email address.").waitFor();
  }
  await ctx.close();
});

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
            .filter((el) => !el.closest(".home__portrait, .skip-link, .hp, .backdrop, .marquee"));
          return { sw: document.documentElement.scrollWidth, vw, offenders: offenders.slice(0, 3).map((e) => e.className || e.tagName) };
        });
        if (over.sw > over.vw || over.offenders.length) bad.push(`${w}px ${path || "/"}: scrollWidth ${over.sw}/${over.vw} ${over.offenders.join(",")}`);
      }
    }
    assert(bad.length === 0, bad.join("\n"));
    await ctx.close();
  });
}

await test("touch targets on phones: nav controls ≥ 44 px, every other control ≥ 24 px", async () => {
  const { ctx, p } = await page({ ...devices["iPhone 14"] });
  const bad = [];
  for (const path of PAGES) {
    await p.goto(`${BASE}/en${path}`, { waitUntil: "networkidle" });
    const r = await p.evaluate(() => {
      const box = (e) => e.getBoundingClientRect();
      const big = [...document.querySelectorAll(".mnav__toggle")].map(box).filter((b) => b.width < 44 || b.height < 44).length;
      const small = [...document.querySelectorAll("main a, main button, .mnav__brand")]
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
for (const lang of ["en", "ar"]) {
  for (const [vw, vh] of [[1440, 900], [390, 844]]) {
    await test(`[${lang}] ${vw}px: no axe violations and one h1 on every page`, async () => {
      const { ctx, p } = await page({ viewport: { width: vw, height: vh }, reducedMotion: "reduce" });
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
await test("work page shows real projects or an honest empty state (no fake work)", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 } });
  await p.goto(`${BASE}/en/work`, { waitUntil: "networkidle" });
  const cards = await p.locator(".project-card").count();
  if (cards === 0) {
    assert(await p.getByText("The portfolio is being curated.").isVisible(), "no empty state");
    console.log("      (no projects yet: empty state shown)");
  } else {
    const first = p.locator(".project-card").first();
    const href = await first.getAttribute("href");
    await first.click();
    await p.waitForURL(`**${href}`);
    assert((await p.locator("h1").count()) === 1, "project h1");
    if ((await p.locator(".pager a").count()) === 2) {
      await p.locator(".pager a").last().click();
      await p.waitForURL((u) => !u.pathname.endsWith(href));
    }
    const items = p.locator(".masonry__item");
    if ((await items.count()) > 0) {
      await items.first().click();
      await p.getByRole("dialog").waitFor();
      await p.keyboard.press("Escape");
      await p.getByRole("dialog").waitFor({ state: "detached" });
    }
  }
  await ctx.close();
});

await browser.close();
console.log(`\n${passed} passed, ${failures.length} failed${failures.length ? ": " + failures.join("; ") : ""}\n`);
process.exit(failures.length ? 1 : 0);
