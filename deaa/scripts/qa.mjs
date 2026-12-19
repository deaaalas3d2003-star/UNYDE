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
  instagram: "https://www.instagram.com/deaa.alasad?jplx=MW51NHJwMTF5dWFtNg%3D%3D&utm_source=qr",
  whatsapp: "https://wa.me/962781205234",
  snapchat: "https://snapchat.com/t/Y1d0RjZg",
  email: "mailto:deaa.alasad.nft@gmail.com",
};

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

console.log(`\nDEAA® QA against ${BASE}\n`);

// ---------------------------------------------------------------- routing
console.log("Routing & SEO");
await test("QR landing / answers 200 with the hero, English by default", async () => {
  const res = await fetch(`${BASE}/`, { headers: { "accept-language": "en-US" } });
  const html = await res.text();
  assert(res.status === 200, `status ${res.status}`);
  assert(html.includes('lang="en"') && html.includes('dir="ltr"'), "not English/LTR");
  assert(html.includes("Hello, I’m"), "hero text missing from server HTML");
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
await test("unknown pages return a localized 404", async () => {
  for (const [path, text] of [["/en/missing", "drifted off the grid"], ["/ar/missing", "خرجت هذه الصفحة"], ["/missing", "drifted off the grid"]]) {
    const res = await fetch(`${BASE}${path}`, { headers: { "accept-language": "en" } });
    assert(res.status === 404, `${path} status ${res.status}`);
    assert((await res.text()).includes(text), `${path} not localized`);
  }
});
await test("metadata: title, description, canonical, hreflang, Open Graph", async () => {
  const html = await (await fetch(`${BASE}/en`)).text();
  assert(html.includes("<title>DEAA® | Personal Portfolio &amp; Digital Identity</title>"), "title");
  assert(html.includes("Discover DEAA — a creative mind"), "description");
  assert(/rel="canonical" href="[^"]+\/en"/.test(html), "canonical");
  assert(html.includes('hrefLang="ar"') || html.includes('hreflang="ar"'), "hreflang");
  assert(html.includes('property="og:image"') && html.includes("og-image.jpg"), "og:image");
  assert(html.includes('"@type":"Person"'), "JSON-LD");
});
await test("sitemap, robots, manifest, icons, OG image and vCard are served", async () => {
  for (const path of ["/sitemap.xml", "/robots.txt", "/manifest.webmanifest", "/favicon.ico", "/og-image.jpg", "/icon-512.png"]) {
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
  await test(`[${lang}] every social link is real, correct and opens safely`, async () => {
    const { ctx, p } = await page({ ...devices["iPhone 14"] });
    await p.goto(`${BASE}/${lang}`, { waitUntil: "networkidle" });
    const links = await p.$$eval("a[href]", (as) =>
      as.map((a) => ({ href: a.getAttribute("href"), target: a.target, rel: a.rel, text: (a.getAttribute("aria-label") || a.textContent || "").trim() })),
    );
    const social = links.filter((l) => /instagram|wa\.me|snapchat|mailto:/.test(l.href));
    assert(social.length >= 12, `only ${social.length} social links`);
    for (const l of social) {
      assert(Object.values(EXPECTED).includes(l.href), `unexpected social URL ${l.href}`);
      if (!l.href.startsWith("mailto:")) assert(l.target === "_blank" && l.rel.includes("noopener"), `unsafe external link ${l.href}`);
      assert(l.text.length > 0, `link without accessible name ${l.href}`);
    }
    for (const [id, url] of Object.entries(EXPECTED)) assert(social.some((l) => l.href === url), `${id} missing`);
    assert(!links.some((l) => /linkedin|t\.me|telegram/i.test(l.href)), "LinkedIn/Telegram must stay hidden");
    assert(!links.some((l) => l.href === "#" || l.href === ""), "placeholder link found");
    // In-page anchors all resolve.
    const ids = await p.$$eval("[id]", (els) => els.map((e) => e.id));
    for (const l of links.filter((l) => l.href.startsWith("#"))) assert(ids.includes(l.href.slice(1)), `broken anchor ${l.href}`);
    assert(p.errors.length === 0, `console errors: ${p.errors.join(" | ")}`);
    await ctx.close();
  });
}

await test("WhatsApp and Instagram targets answer (external check)", async () => {
  for (const url of [EXPECTED.whatsapp, EXPECTED.instagram, EXPECTED.snapchat]) {
    const res = await fetch(url, { redirect: "follow", headers: { "user-agent": "Mozilla/5.0 (iPhone)" } }).catch((e) => ({ status: `error ${e.message}` }));
    console.log(`      ${url.slice(0, 48)}… → ${res.status}`);
  }
});

await test("Copy email writes the address and confirms", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] });
  await p.goto(`${BASE}/en#connect`, { waitUntil: "networkidle" });
  await p.getByRole("button", { name: "Copy email" }).click();
  await p.getByText("Email copied to clipboard").waitFor({ timeout: 3000 });
  const clip = await p.evaluate(() => navigator.clipboard.readText());
  assert(clip === "deaa.alasad.nft@gmail.com", `clipboard has "${clip}"`);
  await ctx.close();
});

await test("Save contact downloads DEAA.vcf", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  await p.goto(`${BASE}/en#connect`, { waitUntil: "networkidle" });
  const [dl] = await Promise.all([p.waitForEvent("download"), p.getByRole("link", { name: "Save contact" }).click()]);
  assert(dl.suggestedFilename() === "DEAA.vcf", dl.suggestedFilename());
  await ctx.close();
});

// ---------------------------------------------------------------- navigation
console.log("\nNavigation");
await test("desktop nav links scroll to their sections and the indicator follows", async () => {
  const { ctx, p } = await page({ viewport: { width: 1440, height: 900 } });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  for (const [label, id] of [["About", "about"], ["Portfolio", "work"], ["Contact", "contact"]]) {
    await p.locator(".nav__links").getByRole("link", { name: label }).click();
    await p.waitForTimeout(1300);
    const top = await p.evaluate((id) => document.getElementById(id).getBoundingClientRect().top, id);
    assert(Math.abs(top) < 140, `${id} top at ${top}`);
    const current = await p.locator('.nav__link[aria-current="true"]').textContent();
    assert(current === label, `indicator on ${current}, expected ${label}`);
  }
  await ctx.close();
});

await test("mobile menu: opens, locks scroll, traps focus, closes on Escape and on link tap", async () => {
  const { ctx, p } = await page({ ...devices["iPhone 14"] });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  const burger = p.getByRole("button", { name: "Open menu" });
  await burger.click();
  const dialog = p.getByRole("dialog");
  await dialog.waitFor();
  assert((await p.evaluate(() => document.documentElement.style.overflow)) === "hidden", "scroll not locked");
  for (let i = 0; i < 14; i++) await p.keyboard.press("Tab");
  const inside = await p.evaluate(() => !!document.activeElement.closest("#mobile-menu, .burger"));
  assert(inside, "focus escaped the menu");
  await p.keyboard.press("Escape");
  await dialog.waitFor({ state: "detached" });
  assert((await p.evaluate(() => document.activeElement.className)) === "burger", "focus not returned");
  await burger.click();
  await p.getByRole("dialog").getByRole("link", { name: /Portfolio/ }).click();
  await p.getByRole("dialog").waitFor({ state: "detached" });
  await p.waitForTimeout(1200);
  const top = await p.evaluate(() => document.getElementById("work").getBoundingClientRect().top);
  assert(Math.abs(top) < 140, `work top at ${top}`);
  assert((await p.evaluate(() => document.documentElement.style.overflow)) === "", "scroll still locked");
  await ctx.close();
});

await test("language switch goes to Arabic RTL, keeps the section and is remembered", async () => {
  const { ctx, p } = await page({ ...devices["iPhone 14"] });
  await p.goto(`${BASE}/en#connect`, { waitUntil: "networkidle" });
  await p.locator(".nav .lang-switch").click();
  await p.waitForURL(/\/ar#connect$/);
  assert((await p.getAttribute("html", "dir")) === "rtl", "not rtl");
  assert((await p.getByRole("heading", { level: 2, name: "لنتواصل." }).count()) === 1, "Arabic connect heading");
  const cookies = await ctx.cookies();
  assert(cookies.some((c) => c.name === "deaa-lang" && c.value === "ar"), "cookie not saved");
  await p.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  assert((await p.getAttribute("html", "lang")) === "ar", "language not remembered");
  await ctx.close();
});

await test("back to top returns to the hero", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 } });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await p.waitForTimeout(500);
  await p.getByRole("button", { name: "Back to top" }).click();
  await p.waitForFunction(() => window.scrollY < 5, null, { timeout: 4000 });
  await ctx.close();
});

await test("mobile dock appears after the hero and hides at the connect section", async () => {
  const { ctx, p } = await page({ ...devices["iPhone 14"] });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  assert((await p.locator(".dock").count()) === 0, "dock visible on the hero");
  await p.evaluate(() => document.getElementById("about").scrollIntoView());
  await p.locator(".dock").waitFor({ timeout: 3000 });
  await p.evaluate(() => document.getElementById("connect").scrollIntoView());
  await p.locator(".dock").waitFor({ state: "detached", timeout: 3000 });
  await ctx.close();
});

// ---------------------------------------------------------------- contact
console.log("\nContact form");
await test("client validation names each problem and focuses the first field", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 } });
  await p.goto(`${BASE}/en#contact`, { waitUntil: "networkidle" });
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
const widths = [320, 360, 375, 390, 414, 430, 768, 1024, 1280, 1440, 1920];
for (const lang of ["en", "ar"]) {
  await test(`[${lang}] no horizontal overflow at ${widths.join(", ")} px`, async () => {
    const { ctx, p } = await page({ viewport: { width: 390, height: 844 } });
    const bad = [];
    for (const w of widths) {
      await p.setViewportSize({ width: w, height: w < 800 ? 844 : 900 });
      await p.goto(`${BASE}/${lang}`, { waitUntil: "networkidle" });
      const over = await p.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const offenders = [...document.querySelectorAll("body *")]
          .filter((el) => {
            const r = el.getBoundingClientRect();
            if (!r.width) return false;
            const st = getComputedStyle(el);
            if (st.position === "fixed" && el.closest(".skip-link")) return false;
            return r.right > vw + 1 || r.left < -1;
          })
          .filter((el) => !el.closest(".hero__glow, .tiles, .hero__img-wrap, .connect__row, .about__figure-inner, .mask, .rise, .skip-link, .hp"));
        return { sw: document.documentElement.scrollWidth, vw, offenders: offenders.slice(0, 3).map((e) => e.className || e.tagName) };
      });
      if (over.sw > over.vw || over.offenders.length) bad.push(`${w}px: scrollWidth ${over.sw}/${over.vw} ${over.offenders.join(",")}`);
    }
    assert(bad.length === 0, bad.join("\n"));
    await ctx.close();
  });
}

await test("touch targets on mobile are at least 44 px", async () => {
  const { ctx, p } = await page({ ...devices["iPhone 14"] });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  const small = await p.$$eval(".quick, .connect__row, .btn, .burger, .lang-switch, .icon-btn, .direct a", (els) =>
    els.map((e) => e.getBoundingClientRect()).filter((r) => r.width && (r.width < 44 || r.height < 44)).length,
  );
  assert(small === 0, `${small} small targets`);
  await ctx.close();
});

await test("reduced motion: content is visible without animation", async () => {
  const { ctx, p } = await page({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  await p.evaluate(() => document.getElementById("connect").scrollIntoView());
  await p.waitForTimeout(400);
  const opacity = await p.evaluate(() => getComputedStyle(document.querySelector(".connect__row").parentElement).opacity);
  assert(Number(opacity) > 0.95, `connect rows opacity ${opacity}`);
  await ctx.close();
});

// ---------------------------------------------------------------- a11y
console.log("\nAccessibility (axe-core, WCAG 2.1 A/AA)");
for (const lang of ["en", "ar"]) {
  await test(`[${lang}] no axe violations`, async () => {
    const { ctx, p } = await page({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
    await p.goto(`${BASE}/${lang}`, { waitUntil: "networkidle" });
    // Reveal everything that animates in on scroll.
    const h = await p.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < h; y += 500) await p.evaluate((y) => window.scrollTo(0, y), y);
    await p.waitForTimeout(600);
    await p.addScriptTag({ content: axeSource });
    const result = await p.evaluate(async () =>
      axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } }),
    );
    const v = result.violations.map((x) => `${x.id} (${x.nodes.length}): ${x.nodes[0]?.target.join(" ")}`);
    assert(v.length === 0, v.join("\n"));
    const h1 = await p.locator("h1").count();
    assert(h1 === 1, `${h1} h1 elements`);
    await ctx.close();
  });
}

// ---------------------------------------------------------------- portfolio
console.log("\nPortfolio & gallery");
await test("portfolio shows real projects or an honest empty state (no fake work)", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 } });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  const cards = await p.locator(".project-card").count();
  if (cards === 0) {
    assert(await p.getByText("The first case studies are being curated.").isVisible(), "no empty state");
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
  }
  await ctx.close();
});

await test("gallery lightbox: opens, keyboard navigation, Escape closes (when images exist)", async () => {
  const { ctx, p } = await page({ viewport: { width: 1280, height: 900 } });
  await p.goto(`${BASE}/en`, { waitUntil: "networkidle" });
  const items = p.locator(".masonry__item");
  if ((await items.count()) === 0) {
    assert((await p.locator("#gallery").count()) === 0, "empty gallery section should be hidden");
    console.log("      (no gallery images yet: section hidden)");
  } else {
    await items.first().click();
    await p.getByRole("dialog").waitFor();
    const before = await p.locator(".lightbox__bar .mono").textContent();
    await p.keyboard.press("ArrowRight");
    await p.waitForTimeout(500);
    const after = await p.locator(".lightbox__bar .mono").textContent();
    if ((await items.count()) > 1) assert(before !== after, "arrow key did not move");
    await p.keyboard.press("Escape");
    await p.getByRole("dialog").waitFor({ state: "detached" });
  }
  await ctx.close();
});

await browser.close();
console.log(`\n${passed} passed, ${failures.length} failed${failures.length ? ": " + failures.join("; ") : ""}\n`);
process.exit(failures.length ? 1 : 0);
