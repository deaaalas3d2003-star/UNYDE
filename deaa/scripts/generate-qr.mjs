// Generates the business-card QR code for the deployed site.
//
//   npm run qr -- https://your-permanent-domain.com
//
// Writes qr-output/deaa-qr.svg (vector, for print) and qr-output/deaa-qr.png
// (2048 px, for sharing), then decodes the PNG to prove it scans back to the
// exact URL. Refuses localhost, private addresses and Vercel preview URLs,
// and checks the URL answers before writing anything.
//
// Options: --allow-preview  accept a *.vercel.app deployment-specific URL
//          --skip-check     do not request the URL first
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import QRCode from "qrcode";
import jsQR from "jsqr";
import { PNG } from "pngjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const input = args.find((a) => !a.startsWith("--"));

function fail(msg) {
  console.error(`\n✗ ${msg}\n`);
  process.exit(1);
}

if (!input) fail("Pass the production URL: npm run qr -- https://your-domain.com");

let url;
try {
  url = new URL(input);
} catch {
  fail(`Not a valid URL: ${input}`);
}

const host = url.hostname.toLowerCase();
const privateHost =
  host === "localhost" ||
  host.endsWith(".local") ||
  host.endsWith(".internal") ||
  /^127\./.test(host) ||
  /^10\./.test(host) ||
  /^192\.168\./.test(host) ||
  /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
  host === "0.0.0.0" ||
  host === "[::1]";

if (url.protocol !== "https:") fail("The QR code must use https://.");
if (privateHost) fail(`${host} is not reachable from a phone. Use the public production domain.`);
// Vercel preview / deployment URLs look like name-git-branch-team.vercel.app or name-abc123xyz-team.vercel.app
if (host.endsWith(".vercel.app") && /-git-|-[a-z0-9]{9}-/.test(host) && !flags.has("--allow-preview")) {
  fail(`${host} looks like a temporary Vercel preview URL. Use the production domain (or pass --allow-preview).`);
}

const target = url.toString().replace(/\/$/, url.pathname === "/" && !url.search ? "" : "/");

if (!flags.has("--skip-check")) {
  try {
    const res = await fetch(target, { redirect: "follow", signal: AbortSignal.timeout(15000) });
    if (!res.ok) fail(`${target} answered HTTP ${res.status}. Deploy first, then generate the QR code.`);
    console.log(`✓ ${target} is live (HTTP ${res.status})`);
  } catch (err) {
    fail(`Could not reach ${target}: ${err.message}`);
  }
}

const options = { errorCorrectionLevel: "Q", margin: 4, color: { dark: "#090909", light: "#FFFFFF" } };
const outDir = resolve(root, "qr-output");
mkdirSync(outDir, { recursive: true });

const svg = await QRCode.toString(target, { ...options, type: "svg" });
writeFileSync(resolve(outDir, "deaa-qr.svg"), svg);
await QRCode.toFile(resolve(outDir, "deaa-qr.png"), target, { ...options, type: "png", width: 2048 });

// Verify: decode the PNG and compare.
const png = PNG.sync.read(readFileSync(resolve(outDir, "deaa-qr.png")));
const decoded = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
if (!decoded || decoded.data !== target) fail(`Verification failed: decoded "${decoded?.data}" instead of "${target}".`);

const modules = QRCode.create(target, options).modules.size;
const minMm = Math.ceil(((modules + 8) * 0.25 * 10)) / 10; // ≥0.25 mm per module for camera reliability
console.log(`✓ Decoded back to ${decoded.data}`);
console.log(`✓ ${modules}×${modules} modules, error correction Q, 4-module quiet zone`);
console.log(`  Print at ${Math.max(20, minMm)} mm or larger on the business card (20 mm minimum recommended).`);
console.log(`  Files: qr-output/deaa-qr.svg (print) and qr-output/deaa-qr.png (2048 px)\n`);
