// Measures how the reels feel on a phone: real touch events (a finger's
// touchstart, touchmoves and touchend through Chromium's input), then where the page
// comes to rest, how long until the next film is actually playing, and the
// frame times during the swipe. Emulates an iPhone 13 in Chromium: this is
// not Safari on a real iPhone.
//   BASE_URL=http://localhost:3000 node scripts/measure-reels.mjs
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium, devices } = require("playwright");
const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const LANG = process.env.LANG_PATH || "en";

const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices["iPhone 13"] });
await ctx.addInitScript(() => sessionStorage.setItem("deaa-intro", "1"));
const p = await ctx.newPage();
await p.goto(`${BASE}/${LANG}/work`, { waitUntil: "networkidle" });
const cdp = await ctx.newCDPSession(p);

// Bring the first film to the middle and let it start.
await p.evaluate(() => {
  const m = document.querySelector(".reel");
  scrollTo({ top: m.getBoundingClientRect().top + scrollY + m.offsetHeight / 2 - innerHeight / 2, behavior: "instant" });
});
await p.waitForTimeout(1500);

const playing = () =>
  p.evaluate(() => {
    const on = [...document.querySelectorAll(".reel video")].find((v) => !v.paused && v.currentTime > 0 && v.readyState >= 3);
    return on?.closest(".reel")?.dataset.title ?? null;
  });

/** A finger on the film moving `dist` px up (negative: down) over `ms`, then lifted. */
async function swipe(dist, ms) {
  const steps = Math.max(4, Math.round(ms / 16));
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 195, y: 420 }] });
  for (let i = 1; i <= steps; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 195, y: 420 - (dist * i) / steps }] });
    await new Promise((r) => setTimeout(r, ms / steps));
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

const GESTURES = [
  { name: "quick flick up (120 px, 100 ms)", dist: 120, ms: 100, expect: "next" },
  { name: "quick flick up (120 px, 100 ms)", dist: 120, ms: 100, expect: "next" },
  { name: "flick down (150 px, 110 ms)", dist: -150, ms: 110, expect: "previous" },
  { name: "slow short drag (60 px, 600 ms)", dist: 60, ms: 600, expect: "same" },
];

const rows = [];
for (const g of GESTURES) {
  await p.evaluate(() => {
    window.__frames = [];
    let last = performance.now();
    const tick = (t) => {
      window.__frames.push(t - last);
      last = t;
      if (window.__frames.length < 600) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const before = await playing();
  const t0 = Date.now();
  await swipe(g.dist, g.ms);
  const lifted = Date.now() - t0;
  let after = null;
  let tPlay = null;
  while (g.expect !== "same" && Date.now() - t0 < 4000) {
    after = await playing();
    if (after && after !== before) {
      tPlay = Date.now() - t0;
      break;
    }
    await p.waitForTimeout(16);
  }
  await p.waitForTimeout(1200);
  const rest = await p.evaluate(() => {
    const vh = innerHeight;
    const reels = [...document.querySelectorAll(".reel")].map((r) => {
      const b = r.getBoundingClientRect();
      return { title: r.dataset.title, off: Math.round(b.top + b.height / 2 - vh / 2) };
    });
    const near = reels.reduce((a, b) => (Math.abs(b.off) < Math.abs(a.off) ? b : a));
    const f = window.__frames.slice(1, 120);
    const long = f.filter((x) => x > 25).length;
    return { near, frames: f.length, long, worst: Math.round(Math.max(...f)) };
  });
  rows.push({ gesture: g.name, expect: g.expect, from: before, restOn: rest.near.title, restOffsetPx: rest.near.off, fingerDownMs: lifted, nextPlayingAfterLiftMs: tPlay === null ? null : tPlay - lifted, playingNow: await playing(), framesOver25ms: `${rest.long}/${rest.frames}`, worstFrameMs: rest.worst });
}
console.table(rows);
await browser.close();
