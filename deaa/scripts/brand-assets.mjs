// Renders the favicon set and the Open Graph image from HTML with the real
// brand fonts, using the Playwright Chromium available on the machine.
// Usage: node scripts/brand-assets.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const b64 = (p) => readFileSync(resolve(root, p)).toString("base64");

const icon = readFileSync(resolve(root, "src/app/[lang]/icon.svg"), "utf8");
const portrait = `data:image/jpeg;base64,${b64("public/images/deaa-portrait.jpg")}`;
const font = `data:font/woff2;base64,${b64("src/fonts/inter-var.woff2")}`;

const browser = await chromium.launch();
const page = await browser.newPage();

async function shot(html, w, h, out, type = "png") {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(html, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const buf = await page.screenshot({ type, quality: type === "jpeg" ? 90 : undefined, omitBackground: type === "png" });
  writeFileSync(resolve(root, out), buf);
  console.log("wrote", out);
  return buf;
}

const iconHtml = (size, pad = 0) =>
  `<html><body style="margin:0;background:transparent"><div style="width:${size}px;height:${size}px;padding:${pad}px;box-sizing:border-box;background:${pad ? "#090909" : "transparent"}">${icon.replace("<svg ", `<svg width="${size - pad * 2}" height="${size - pad * 2}" `)}</div></body></html>`;

await shot(iconHtml(180, 0), 180, 180, "src/app/[lang]/apple-icon.png");
await shot(iconHtml(192), 192, 192, "public/icon-192.png");
await shot(iconHtml(512), 512, 512, "public/icon-512.png");
const fav32 = await shot(iconHtml(32), 32, 32, "public/favicon-32.png");

// favicon.ico containing one 32x32 PNG.
const header = Buffer.alloc(22);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(1, 4);
header.writeUInt8(32, 6);
header.writeUInt8(32, 7);
header.writeUInt8(0, 8);
header.writeUInt8(0, 9);
header.writeUInt16LE(1, 10);
header.writeUInt16LE(32, 12);
header.writeUInt32LE(fav32.length, 14);
header.writeUInt32LE(22, 18);
writeFileSync(resolve(root, "public/favicon.ico"), Buffer.concat([header, fav32]));
console.log("wrote public/favicon.ico");

const og = `<!doctype html><html><head><style>
@font-face{font-family:Inter;src:url(${font}) format("woff2");font-weight:100 900}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:#090909;color:#F9F9F9;font-family:Inter;font-optical-sizing:auto;display:grid;grid-template-columns:1fr 430px;overflow:hidden}
.l{padding:56px 0 52px 64px;display:flex;flex-direction:column;justify-content:space-between;position:relative}
.label{display:flex;align-items:center;gap:12px;font-size:22px;color:#D4D4D8;font-weight:500}
.label:before{content:"";width:14px;height:14px;border-radius:3px;background:#5B6EF5}
.mark{font-size:228px;font-weight:700;letter-spacing:-.065em;line-height:.8;display:flex;align-items:flex-start}
.mark sup{font-size:.24em;font-weight:500;letter-spacing:0;margin:.02em 0 0 .12em;line-height:1}
.st{font-size:30px;font-weight:600;letter-spacing:-.02em;line-height:1.2;max-width:15em}
.r{position:relative;margin:24px 24px 24px 0;border-radius:24px;overflow:hidden;background:#2a2d2c}
.r img{width:100%;height:100%;object-fit:cover;object-position:50% 25%}
.glow{position:absolute;left:-10%;bottom:-40%;width:90%;height:80%;background:radial-gradient(closest-side,rgba(91,110,245,.22),transparent);filter:blur(10px)}
</style></head><body>
<div class="l"><div class="glow"></div><div class="label">Personal Portfolio &amp; Digital Identity</div>
<div><div class="mark">DEAA<sup>®</sup></div><p class="st" style="margin-top:34px">Creative Mind. Digital Vision.<br>Endless Possibilities.</p></div></div>
<div class="r"><img src="${portrait}"></div>
</body></html>`;
await shot(og, 1200, 630, "public/og-image.jpg", "jpeg");

await browser.close();
