/* Accessibility audit: runs axe-core (WCAG 2.0/2.1 A + AA rules) on the main routes,
 * in Arabic and English, light and dark, on desktop and phone.
 * Needs axe-core: `npm i axe-core` anywhere and set AXE=/path/to/axe.min.js, or install it next to this folder.
 * Usage: node tests/a11y.cjs            → prints violations, exits 1 if any
 *        ROUTES=home,more node tests/a11y.cjs */
const fs = require("fs");
const { start, signedIn, go } = require("./lib.cjs");
const AXE = process.env.AXE || (() => { try { return require.resolve("axe-core/axe.min.js"); } catch { return ""; } })();
if (!AXE || !fs.existsSync(AXE)) { console.error("axe-core not found: set AXE=/path/to/axe.min.js"); process.exit(2); }
const SRC = fs.readFileSync(AXE, "utf8");
const ROUTES = (process.env.ROUTES || "home,community,c-hm302,messages,m-d-p1,courses,course-hm302,course-hm302-materials,course-hm202-practice,plan,search,profile,u-p1,privacy,prefs,more,path,cards,rooms,r-rm1,partners,market,events,projects,cv,timetable,offline,journey,badges,skills,mentors,recap,trust").split(",");

(async () => {
  const { browser, stop } = await start();
  const found = new Map();
  const combos = [["ar", "light", 1440], ["ar", "dark", 1440], ["en", "light", 390], ["en", "dark", 1440]];
  for (const [lang, theme, width] of combos) {
    const p = await signedIn(browser, { width, height: width > 500 ? 900 : 844, touch: width < 500, lang, theme, still: true });
    await p.addScriptTag({ content: SRC });
    for (const r of ROUTES) {
      await go(p, r, 450);
      if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ content: SRC });
      const res = await p.evaluate(async () => {
        const out = await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] }, resultTypes: ["violations"] });
        return out.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 4).map((n) => n.target.join(" ") + (n.any[0]?.message ? " — " + n.any[0].message : "")) }));
      });
      for (const v of res) {
        const k = v.id;
        if (!found.has(k)) found.set(k, { ...v, where: new Set(), samples: new Set() });
        const f = found.get(k); f.where.add(`${lang}/${theme}/${width}:${r}`); v.nodes.forEach((n) => f.samples.size < 8 && f.samples.add(n));
      }
    }
    await p.context().close();
  }
  await stop();
  if (!found.size) { console.log(`A11Y OK — no WCAG A/AA violations on ${ROUTES.length} routes × ${combos.length} setups`); return; }
  for (const f of found.values()) {
    console.log(`\n✗ ${f.id} (${f.impact}) — ${f.help}\n  on ${f.where.size} pages, e.g. ${[...f.where].slice(0, 5).join(", ")}`);
    for (const s of f.samples) console.log("   · " + s);
  }
  process.exit(1);
})();
