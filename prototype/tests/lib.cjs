/* Shared helpers for the prototype test scripts (Playwright, no test runner needed).
 * Every script starts its own static server on PORT (default 8090; set PORT=… to change). */
const { chromium } = require("playwright");
const { serve } = require("./serve.cjs");
const PORT = +process.env.PORT || 8090;
const BASE = `http://localhost:${PORT}/index.html`;

async function start() {
  const srv = await serve(PORT);
  const browser = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: "localhost,127.0.0.1" } : undefined });
  return { browser, srv, async stop() { await browser.close(); srv.close(); } };
}

/* Opens the prototype in a new context and signs in with the demo account (skips onboarding). */
async function signedIn(browser, { width = 1440, height = 900, touch = false, lang, theme, errors, still = false, clock } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, ignoreHTTPSErrors: true, reducedMotion: still ? "reduce" : "no-preference" });
  const p = await ctx.newPage();
  if (errors) {
    p.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
    p.on("pageerror", (e) => errors.push(`pageerror: ${e}`));
  }
  if (clock) await p.clock.setFixedTime(new Date(clock)); // same date every run, for screenshots
  await p.goto(BASE);
  await p.waitForSelector("#a-id");
  await p.fill("#a-id", "2026001"); await p.fill("#a-pw", "x");
  await p.click(".auth-form button[type=submit]");
  await p.waitForSelector("[data-act=onbskip]");
  await p.click("[data-act=onbskip]");
  await p.waitForSelector(".shell");
  await p.waitForTimeout(800);
  if (lang || theme) {
    await p.evaluate(([lang, theme]) => {
      const s = JSON.parse(localStorage.getItem("unyde-demo-v2"));
      if (lang) s.lang = lang; if (theme) s.theme = theme;
      localStorage.setItem("unyde-demo-v2", JSON.stringify(s));
    }, [lang, theme]);
    await p.reload(); await p.waitForSelector(".shell"); await p.waitForTimeout(500);
  }
  return p;
}

const go = async (p, h, ms = 350) => { await p.evaluate((h) => (location.hash = h), h); await p.waitForTimeout(ms); };

module.exports = { start, signedIn, go, BASE, PORT };
