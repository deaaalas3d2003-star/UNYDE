/* Performance snapshot: load metrics, bytes shipped, and how long each route takes to render.
 * Runs on the local static server (no network latency, no throttling), so numbers are a
 * relative baseline for comparing versions, not what a student on a phone will see.
 * Usage: node tests/perf.cjs   (CPU=4 node tests/perf.cjs to emulate a 4× slower CPU) */
const { start, signedIn, go } = require("./lib.cjs");
const CPU = +process.env.CPU || 1;
const ROUTES = ["home", "community", "messages", "courses", "course-hm302", "course-hm302-materials", "plan", "path", "profile", "more", "cards", "events", "market", "prefs"];
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

(async () => {
  const { browser, stop } = await start();
  const p = await signedIn(browser, { width: 1440, height: 900 });
  const cdp = await p.context().newCDPSession(p);
  if (CPU > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU });

  // cold load of the signed-in app
  await p.reload({ waitUntil: "load" }); await p.waitForTimeout(1200);
  const load = await p.evaluate(() => {
    const n = performance.getEntriesByType("navigation")[0], fcp = performance.getEntriesByName("first-contentful-paint")[0];
    const res = performance.getEntriesByType("resource");
    const kb = (f) => Math.round(res.filter(f).reduce((s, r) => s + (r.decodedBodySize || 0), 0) / 1024);
    return { dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), fcp: fcp ? Math.round(fcp.startTime) : null,
      js: kb((r) => /\.js(\?|$)/.test(r.name)), css: kb((r) => /\.css(\?|$)/.test(r.name)), fonts: kb((r) => /font|woff/.test(r.name)), requests: res.length,
      nodes: document.querySelectorAll("*").length };
  });
  const lt = await p.evaluate(() => new Promise((ok) => { let tot = 0, n = 0; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { tot += e.duration; n++; } }).observe({ type: "longtask", buffered: true }); } catch {} setTimeout(() => ok({ n, tot: Math.round(tot) }), 300); }));

  // route render: hash change → next two frames (layout + paint scheduled)
  const rows = [];
  for (const r of ROUTES) {
    const times = [];
    for (let i = 0; i < 5; i++) {
      await go(p, "search", 120);
      times.push(await p.evaluate((r) => new Promise((ok) => { const t0 = performance.now(); location.hash = r; requestAnimationFrame(() => requestAnimationFrame(() => ok(performance.now() - t0))); }), r));
      await p.waitForTimeout(150);
    }
    rows.push([r, med(times)]);
  }
  // same-route update (morph path): toggle "helpful" on the first post
  await go(p, "home", 400);
  const upd = [];
  for (let i = 0; i < 6; i++) upd.push(await p.evaluate(() => new Promise((ok) => { const b = document.querySelector(".post [data-act=helpful]"); const t0 = performance.now(); b.click(); requestAnimationFrame(() => requestAnimationFrame(() => ok(performance.now() - t0))); })));
  const sync = [];
  for (let i = 0; i < 6; i++) sync.push(await p.evaluate(() => { const b = document.querySelector(".post [data-act=helpful]"); const t0 = performance.now(); b.click(); return performance.now() - t0; }));
  await browser.startTracing(p, { categories: ["devtools.timeline"] });
  for (let i = 0; i < 4; i++) await p.evaluate(() => new Promise((ok) => { document.querySelector(".post [data-act=helpful]").click(); requestAnimationFrame(() => requestAnimationFrame(ok)); }));
  const tr = JSON.parse((await browser.stopTracing()).toString()).traceEvents.filter((e) => e.ph === "X" && e.dur && /^(EventDispatch|UpdateLayoutTree|Layout|Paint|PrePaint|Layerize|ParseHTML)$/.test(e.name));
  const mainMs = tr.reduce((s, e) => s + e.dur, 0) / 1000 / 4;
  const idle = await p.evaluate(() => new Promise((ok) => { const t0 = performance.now(); requestAnimationFrame(() => requestAnimationFrame(() => ok(performance.now() - t0))); }));
  const focusKept = await p.evaluate(() => { document.querySelector(".post [data-act=opencm]")?.click(); const i = document.querySelector("[id^=cf-]"); if (!i) return "n/a"; i.focus(); i.value = "typing…"; document.querySelector(".post [data-act=helpful]").click(); return document.activeElement === i && i.value === "typing…"; });
  await stop();

  console.log(`\nUNYDE prototype performance (local server, CPU ×${CPU})`);
  console.log(`  first contentful paint ${load.fcp} ms · DOMContentLoaded ${load.dcl} ms · load ${load.load} ms`);
  console.log(`  shipped (uncompressed): JS ${load.js} KB · CSS ${load.css} KB · fonts ${load.fonts} KB · ${load.requests} requests · ${load.nodes} DOM nodes on home`);
  console.log(`  long tasks during load: ${lt.n} (${lt.tot} ms total)`);
  console.log(`  route render (median of 5, hash change → painted frame):`);
  for (const [r, ms] of rows) console.log(`    ${r.padEnd(24)} ${ms.toFixed(1)} ms`);
  console.log(`  same-page update (toggle helpful): script ${med(sync).toFixed(1)} ms · main-thread work incl. style/layout/paint ≈ ${mainMs.toFixed(1)} ms · hash→frame ${med(upd).toFixed(1)} ms (an idle two-frame wait alone is ${idle.toFixed(1)} ms here)`);
  console.log(`  typed text + focus kept across a same-page update: ${focusKept}`);
})();
