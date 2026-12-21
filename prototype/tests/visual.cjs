/* Visual regression: screenshots key pages (Arabic + English, light + dark, desktop + phone)
 * with a fixed date and no motion, and compares them with a saved baseline pixel by pixel.
 *   node tests/visual.cjs --update   → save the current look as the baseline (tests/baseline/)
 *   node tests/visual.cjs            → compare; changed pages get a diff image in tests/diff/
 * Baselines depend on the machine's fonts and browser, so they are kept local (see .gitignore).
 * THRESHOLD (default 0.002 = 0.2% of pixels) sets how much change is still a pass. */
const fs = require("fs"), path = require("path");
const { start, signedIn, go } = require("./lib.cjs");
const UPDATE = process.argv.includes("--update");
const BASE = path.join(__dirname, "baseline"), DIFF = path.join(__dirname, "diff");
const THRESHOLD = +process.env.THRESHOLD || 0.002;
const ROUTES = ["home", "courses", "course-hm302", "plan", "profile", "more", "cards", "prefs", "badges"];
const SETUPS = [["ar", "light", 1440, 900], ["ar", "dark", 390, 844], ["en", "dark", 1440, 900], ["en", "light", 390, 844]];

async function compare(page, a, b) {
  // decode both PNGs in the browser and count pixels that differ noticeably
  return page.evaluate(async ([a, b]) => {
    const img = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = "data:image/png;base64," + src; });
    const [A, B] = await Promise.all([img(a), img(b)]);
    if (A.width !== B.width || A.height !== B.height) return { ratio: 1, note: `size ${A.width}×${A.height} → ${B.width}×${B.height}` };
    const c = (I) => { const cv = new OffscreenCanvas(I.width, I.height), x = cv.getContext("2d"); x.drawImage(I, 0, 0); return x.getImageData(0, 0, I.width, I.height); };
    const da = c(A), db = c(B), out = new ImageData(A.width, A.height); let n = 0;
    for (let i = 0; i < da.data.length; i += 4) {
      const d = Math.abs(da.data[i] - db.data[i]) + Math.abs(da.data[i + 1] - db.data[i + 1]) + Math.abs(da.data[i + 2] - db.data[i + 2]);
      if (d > 48) { n++; out.data[i] = 255; out.data[i + 1] = 0; out.data[i + 2] = 80; out.data[i + 3] = 255; }
      else { const g = (db.data[i] + db.data[i + 1] + db.data[i + 2]) / 3; out.data[i] = out.data[i + 1] = out.data[i + 2] = g; out.data[i + 3] = 70; }
    }
    const cv = new OffscreenCanvas(A.width, A.height); cv.getContext("2d").putImageData(out, 0, 0);
    const blob = await cv.convertToBlob({ type: "image/png" }), buf = new Uint8Array(await blob.arrayBuffer());
    let s = ""; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return { ratio: n / (A.width * A.height), diff: btoa(s) };
  }, [a, b]);
}

(async () => {
  fs.mkdirSync(BASE, { recursive: true });
  const { browser, stop } = await start();
  const fails = [], missing = []; let checked = 0;
  for (const [lang, theme, w, h] of SETUPS) {
    const p = await signedIn(browser, { width: w, height: h, touch: w < 500, lang, theme, still: true, clock: "2026-10-14T10:00:00" });
    for (const r of ROUTES) {
      await go(p, r, 700);
      await p.evaluate(() => document.fonts.ready);
      const name = `${lang}-${theme}-${w}-${r}.png`, file = path.join(BASE, name);
      const shot = await p.screenshot({ animations: "disabled", caret: "hide" });
      if (UPDATE) { fs.writeFileSync(file, shot); continue; }
      if (!fs.existsSync(file)) { missing.push(name); continue; }
      const res = await compare(p, fs.readFileSync(file).toString("base64"), shot.toString("base64")); checked++;
      if (res.ratio > THRESHOLD) {
        fs.mkdirSync(DIFF, { recursive: true });
        if (res.diff) fs.writeFileSync(path.join(DIFF, name), Buffer.from(res.diff, "base64"));
        fs.writeFileSync(path.join(DIFF, name.replace(".png", ".now.png")), shot);
        fails.push(`${name}: ${(res.ratio * 100).toFixed(2)}% of pixels changed${res.note ? " (" + res.note + ")" : ""}`);
      }
    }
    await p.context().close();
  }
  await stop();
  if (UPDATE) { console.log(`baseline saved: ${SETUPS.length * ROUTES.length} screenshots in tests/baseline/`); return; }
  if (missing.length) console.log(`no baseline for ${missing.length} screenshots: run with --update first`);
  console.log(fails.length ? "VISUAL CHANGES\n" + fails.join("\n") + "\n(diff images in tests/diff/)" : `VISUAL OK — ${checked} screenshots match the baseline`);
  if (fails.length || missing.length) process.exitCode = 1;
})();
