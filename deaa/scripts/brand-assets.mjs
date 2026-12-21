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
const portrait = `data:image/png;base64,${b64("public/assets/portrait/deaa-cutout.png")}`;
const background = `data:image/jpeg;base64,${b64("public/assets/background/metallic.jpg")}`;
const display = `data:font/woff2;base64,${b64("src/fonts/bodoni-moda.woff2")}`;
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
  `<html><body style="margin:0;background:transparent"><div style="width:${size}px;height:${size}px;padding:${pad}px;box-sizing:border-box;background:${pad ? "#080808" : "transparent"}">${icon.replace("<svg ", `<svg width="${size - pad * 2}" height="${size - pad * 2}" `)}</div></body></html>`;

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
@font-face{font-family:Display;src:url(${display}) format("woff2");font-weight:400 900}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;color:#fff;font-family:Inter;overflow:hidden;position:relative;background:#6d6d6d url(${background}) 38% center/cover no-repeat}
.scrim{position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 40%,rgba(8,8,8,.18),rgba(8,8,8,.5)),rgba(8,8,8,.22)}
.panel{position:absolute;inset:40px 64px;border:1px solid rgba(255,255,255,.29);border-radius:8px;background:rgba(255,255,255,.05);backdrop-filter:blur(16px);overflow:hidden}
.micro{position:absolute;left:28px;top:20px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.8)}
.title{position:absolute;left:0;right:0;top:52px;text-align:center;font-family:Display;font-size:220px;line-height:.8;white-space:nowrap}
.portrait{position:absolute;left:0;right:0;margin:auto;width:520px;height:520px;bottom:-68px;-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 12%,#000 72%,transparent 88%)}
.portrait img{width:100%;height:100%;object-fit:contain;object-position:50% 100%}
.st{position:absolute;left:28px;bottom:28px;font-size:26px;line-height:1.2;max-width:300px}
.mark{position:absolute;right:28px;bottom:84px;font-family:Display;font-size:58px;line-height:1}
.mark sup{font-size:.36em;vertical-align:1.45em;line-height:0}
.desc{position:absolute;right:28px;bottom:28px;font-size:18px;line-height:1.3;color:#d6d6d6;text-align:right}
</style></head><body><div class="scrim"></div>
<div class="panel"><div class="micro">DEAA® — Independent Creative Portfolio</div>
<div class="title">I’m DEAA</div>
<div class="portrait"><img src="${portrait}"></div>
<p class="st">Creative Mind. Digital Vision. Endless Possibilities.</p>
<p class="mark">DEAA<sup>®</sup></p><p class="desc">Hotel Management student<br>at The Hashemite University</p></div>
</body></html>`;
await shot(og, 1200, 630, "public/og-image.jpg", "jpeg");

await browser.close();
