// Renders DEAA's CV as two A4 PDFs (English and Arabic) from HTML with the
// site's own fonts, using the Playwright Chromium on the machine.
// Every line comes from what DEAA gave for the site (src/i18n, src/config):
// add nothing here that is not on the site.
// Usage: node scripts/cv.mjs   →  public/cv/Deaa-Alasad-CV-EN.pdf, public/cv/Deaa-Alasad-CV-AR.pdf
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const b64 = (p) => readFileSync(resolve(root, p)).toString("base64");
const font = (p) => `url(data:font/woff2;base64,${b64(p)}) format("woff2")`;
// The same portrait as the home page (background removed, face untouched), in black and white.
// Scaled down for print, good enough for print.
const sharp = require("sharp");
const small = await sharp(resolve(root, "public/assets/portrait/deaa-cutout.png")).resize(900).grayscale().linear(1.12, -10).webp({ quality: 88 }).toBuffer();
const photo = `data:image/webp;base64,${small.toString("base64")}`;

// The portfolio address printed on the CV: the same one the card's QR uses.
const siteSrc = readFileSync(resolve(root, "src/config/site.ts"), "utf8");
const portfolio = siteSrc.match(/qrUrl:\s*"([^"]+)"/)[1].replace(/^https?:\/\//, "");

const siteUrl = siteSrc.match(/qrUrl:\s*"([^"]+)"/)[1];
// Where each contact line opens when it is clicked in the PDF.
const links = {
  email: "mailto:deaa.alasad.nft@gmail.com",
  whatsapp: "https://wa.me/962781205234",
  instagram: "https://www.instagram.com/deaa.alasad/",
  site: siteUrl,
};
// A QR to the site, for a CV that was printed (dark on light, as scanners expect).
const QRCode = require("qrcode");
const qrSvg = await QRCode.toString(siteUrl, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#111111", light: "#00000000" } });

const contact = {
  email: "deaa.alasad.nft@gmail.com",
  phone: "+962 78 120 5234",
  instagram: "@deaa.alasad",
};

const text = {
  en: {
    dir: "ltr",
    role: "3D Artist · Graphic Designer",
    sub: "Hotel Management student · Open to learning and training",
    personal: "Personal details",
    details: [
      ["Location", "Amman, Jordan"],
      ["Age", "23"],
      ["Height", "183 cm"],
      ["Weight", "60 kg"],
    ],
    contactT: "Contact",
    contact: [
      ["Email", contact.email, links.email],
      ["WhatsApp", contact.phone, links.whatsapp],
      ["Instagram", contact.instagram, links.instagram],
      ["Portfolio", portfolio, links.site],
    ],
    langsT: "Languages",
    langs: [
      ["Arabic", "Native"],
      ["English", "Good"],
    ],
    skillsT: "Skills",
    skills: ["3D Design", "Blender", "AI", "Graphic Design", "Customer Service", "Food & Beverage Service", "Teamwork", "Communication", "Fast Learner"],
    profileT: "About me",
    profile:
      "Third-year Hotel Management student at The Hashemite University who worked in Food & Beverage at Geneva Hotel, a four-star hotel, from August 2025 to October 2026. Alongside my studies I make 3D films and posters, I’m building an app for university students, and I’m learning AI automation. Open to learning and training opportunities.",
    expT: "Experience",
    exp: [["Food & Beverage", "Geneva Hotel · four-star · Amman", "Aug 2025 – Oct 2026"]],
    eduT: "Education",
    edu: [["Bachelor’s in Hotel Management", "The Hashemite University", "2024 – 2028 · expected"]],
    workT: "Personal work",
    work: [
      // [what, about it, the kind (in the timeline's first column)]
      ["Toyota Supra · Ford Mustang · Mercedes\u2011AMG", "3D films", "Films"],
      ["Porsche RWB", "3D still", "Still"],
      ["Seven posters and portraits", "3D, on the portfolio", "Posters"],
      ["My first app", "For university students · in progress", "App"],
    ],
    qrT: "Scan to see my work",
    noteT: "Note:",
    note: "Personal 3D work, not commissioned by or affiliated with the brands shown.",
  },
  ar: {
    dir: "rtl",
    role: "فنان ثلاثي الأبعاد · مصمم جرافيك",
    sub: "طالب إدارة فنادق · متاح للتعلّم والتدريب",
    personal: "معلومات شخصية",
    details: [
      ["الإقامة", "عمّان، الأردن"],
      ["العمر", "23"],
      ["الطول", "183 سم"],
      ["الوزن", "60 كغ"],
    ],
    contactT: "التواصل",
    contact: [
      ["البريد", contact.email, links.email],
      ["واتساب", contact.phone, links.whatsapp],
      ["إنستغرام", contact.instagram, links.instagram],
      ["معرض الأعمال", portfolio, links.site],
    ],
    langsT: "اللغات",
    langs: [
      ["العربية", "اللغة الأم"],
      ["الإنجليزية", "جيدة"],
    ],
    skillsT: "المهارات",
    skills: ["التصميم ثلاثي الأبعاد", "Blender", "الذكاء الاصطناعي", "التصميم الجرافيكي", "خدمة العملاء", "خدمة الطعام والشراب", "العمل الجماعي", "التواصل", "سرعة التعلّم"],
    profileT: "عنّي",
    profile:
      "طالب بكالوريوس سنة ثالثة في الجامعة الهاشمية بتخصص إدارة الفنادق، وعملت في قسم الطعام والشراب في فندق جنيفا، فندق أربع نجوم، من آب 2025 حتى تشرين الأول 2026. إلى جانب دراستي أصنع أفلاماً وبوسترات ثلاثية الأبعاد، وأبني تطبيقاً لطلاب الجامعات، وأتعلّم أتمتة الذكاء الاصطناعي. متاح لفرص التعلّم والتدريب.",
    expT: "الخبرة",
    exp: [["الطعام والشراب", "فندق جنيفا · أربع نجوم · عمّان", "08/2025 – 10/2026"]],
    eduT: "التعليم",
    edu: [["بكالوريوس إدارة الفنادق", "الجامعة الهاشمية", "2024 – 2028 · متوقع"]],
    workT: "أعمال شخصية",
    work: [
      ["Toyota Supra · Ford Mustang · Mercedes\u2011AMG", "أفلام ثلاثية الأبعاد", "أفلام"],
      ["Porsche RWB", "صورة ثلاثية الأبعاد", "صورة"],
      ["سبعة بوسترات وبورتريهات", "ثلاثية الأبعاد، في معرض الأعمال", "بوسترات"],
      ["تطبيقي الأول", "لطلاب الجامعات · قيد العمل", "تطبيق"],
    ],
    qrT: "امسح لمشاهدة أعمالي",
    noteT: "ملاحظة:",
    note: "أعمال ثلاثية الأبعاد شخصية، غير مكلّف بها من العلامات التجارية الظاهرة ولا مرتبطة بها.",
  },
};

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
// A timeline: the time on one side, a dot on the line, what and where on the other.
const line = (list) =>
  `<ol class="tl">${list.map(([a, b, c]) => `<li><span class="tl__when">${esc(c || "")}</span><i></i><div><b>${esc(a)}</b><span>${esc(b)}</span></div></li>`).join("")}</ol>`;
const pairs = (list) =>
  list.map(([a, b, href]) => `<div class="pair"><span>${esc(a)}</span>${href ? `<a href="${href}" dir="auto">${esc(b)}</a>` : `<b dir="auto">${esc(b)}</b>`}</div>`).join("");
// Two letters in each circle; the ring is whole (no levels: none were given).
const codes = ["3D", "BL", "AI", "GD", "CS", "FB", "TW", "CM", "FL"];
const head = (title) => `<div class="bar"><span></span><span></span></div><h2>${esc(title)}</h2>`;

function html(l) {
  const t = text[l];
  const ar = l === "ar";
  const sans = ar ? "Plex,Inter" : "Inter";
  return `<!doctype html><html lang="${l}" dir="${t.dir}"><head><meta charset="utf-8"><title>Deaa Alasad — CV</title><style>
@font-face{font-family:Inter;src:${font("src/fonts/inter-var.woff2")};font-weight:100 900}
@font-face{font-family:Plex;src:${font("src/fonts/plex-arabic-400.woff2")};font-weight:400}
@font-face{font-family:Playfair;src:${font("scripts/fonts/playfair-display-700.woff2")};font-weight:700}
@font-face{font-family:Kufi;src:${font("src/fonts/reem-kufi-arabic.woff2")};font-weight:400 700}
@font-face{font-family:Plex;src:${font("src/fonts/plex-arabic-700.woff2")};font-weight:700}
@page{size:A4;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{width:210mm;height:297mm;overflow:hidden;font-family:${sans};font-size:8.6pt;line-height:1.45;color:#111;background:#f2f2f2;display:grid;grid-template-columns:84mm 1fr}
aside{position:relative;background:#e6e6e6;overflow:hidden}
.name{position:absolute;inset-inline:0;text-align:center;top:${ar ? "11.5mm" : "13.5mm"};z-index:2;font-family:${ar ? "Kufi" : "Playfair"};font-weight:${ar ? 600 : 700};font-size:${ar ? "34pt" : "30pt"};line-height:${ar ? 1.25 : 1};letter-spacing:${ar ? "0" : "0"};white-space:nowrap;text-shadow:0 0 .5mm #d8d8d8,0 0 1mm #d8d8d8,0 0 2mm #d8d8d8,0 0 3mm rgba(216,216,216,.8)}
.photo{position:absolute;inset-inline:0;top:0;height:104mm;background:radial-gradient(90% 80% at 50% 45%,#dcdcdc,#cfcfcf);overflow:hidden}
/* The portrait's top edge (a straight cut through the hair) fades into the grey, under the name. */
.photo img{position:absolute;left:50%;bottom:0;height:84mm;transform:translateX(-50%);-webkit-mask-image:linear-gradient(to bottom,transparent 0,transparent 0,#000 7mm);mask-image:linear-gradient(to bottom,transparent 0,transparent 0,#000 7mm)}
.dark{position:absolute;inset:auto 0 0 0;top:104mm;background:#0e0e0e;color:#eee;padding:12mm 12mm 12mm}
.dark h2{color:#fff;margin:0 0 2.6mm}
.dark section{margin-bottom:6.5mm}
.dark p{color:#cfcfcf;text-align:justify}
.pair{display:flex;justify-content:space-between;gap:3mm;padding:.9mm 0;border-bottom:1px solid rgba(255,255,255,.12)}
.pair span{color:#9a9a9a}
.pair b,.pair a{font-weight:500;color:#f2f2f2;word-break:break-all;text-align:end;text-decoration:none}
.qr{position:absolute;bottom:11mm;inset-inline:12mm;display:flex;align-items:center;gap:4mm;text-decoration:none;color:#cfcfcf}
.qr__code{flex:none;width:19mm;height:19mm;padding:1.5mm;background:#f2f2f2;border-radius:1mm}
.qr__code svg{display:block;width:100%;height:100%}
.qr b{display:block;color:#fff;font-weight:700;font-size:9pt;margin-bottom:.6mm}
.qr span{font-size:8pt;color:#9a9a9a}
.grid2{display:grid;grid-template-columns:1fr 1fr;column-gap:5mm}
.grid2--first .pair:first-child{grid-column:1/-1}
main{padding:13mm 12mm 12mm;font-size:9.6pt;display:flex;flex-direction:column}
.bar{display:flex;height:1.1mm;margin-bottom:5mm}
.bar span:first-child{flex:1;background:#b5b5b5}
.bar span:last-child{flex:1;background:#111}
h2{font-family:${ar ? "Plex" : "Inter"};font-weight:800;font-size:${ar ? "13pt" : "12pt"};letter-spacing:${ar ? "0" : ".02em"};text-transform:uppercase;margin-bottom:4mm}
main section{margin-bottom:10mm}
.tl{list-style:none;position:relative}
.tl li{display:grid;grid-template-columns:25mm 7mm 1fr;align-items:start;padding-bottom:6mm;position:relative}
.tl li:last-child{padding-bottom:0}
.tl__when{font-weight:700;font-size:8.8pt;padding-top:.2mm}
.tl i{position:relative;justify-self:center;width:2.8mm;height:2.8mm;border:1.2px solid #111;border-radius:50%;background:#f2f2f2;margin-top:1.1mm;z-index:1}
.tl li:not(:last-child) i::after{content:"";position:absolute;left:50%;top:2.6mm;width:1.2px;margin-left:-.6px;height:calc(100% + 30mm);background:#111}
.tl li{overflow:hidden}
.tl div{display:flex;flex-direction:column}
.tl b{font-weight:700}
.tl div span{font-style:${ar ? "normal" : "italic"};color:#444}
.skills{display:grid;grid-template-columns:repeat(5,1fr);gap:6mm 2mm;text-align:center}
.ring{width:16.5mm;height:16.5mm;margin:0 auto 1.6mm;border-radius:50%;border:1.4px solid #111;display:grid;place-items:center;position:relative;font-family:Inter;font-weight:800;font-size:12pt}
.ring::before{content:"";position:absolute;inset:1.6mm;border-radius:50%;border:2.4mm solid #bdbdbd}
.ring b{position:relative}
.skills small{font-size:7.8pt;color:#333;display:block;line-height:1.25}
.note{font-size:8.4pt;color:#333;margin-top:auto}
.note b{display:block;font-weight:700;margin-bottom:1mm}
</style></head><body>
<aside>
<div class="name" dir="${ar ? "rtl" : "ltr"}">${ar ? "ضياء الأسعد" : "Deaa Alasad"}</div>
<div class="photo"><img src="${photo}" alt="Deaa Alasad"></div>
<div class="dark">
<section><h2>${t.profileT}</h2><p>${esc(t.profile)}</p></section>
<section><h2>${t.contactT}</h2>${pairs(t.contact)}</section>
<section><h2>${t.personal}</h2><div class="grid2 grid2--first">${pairs(t.details)}</div></section>
<section><h2>${t.langsT}</h2><div class="grid2">${pairs(t.langs)}</div></section>
<a class="qr" href="${links.site}"><span class="qr__code">${qrSvg}</span><span><b>${esc(t.qrT)}</b><span dir="ltr">${esc(portfolio)}</span></span></a>
</div>
</aside>
<main>
<section>${head(t.eduT)}${line(t.edu)}</section>
<section>${head(t.expT)}${line(t.exp)}</section>
<section>${head(t.workT)}${line(t.work.map(([a, b, c]) => [a, b, c]))}</section>
<section>${head(t.skillsT)}<div class="skills">${t.skills.map((s, i) => `<div><div class="ring"><b>${codes[i]}</b></div><small>${esc(s)}</small></div>`).join("")}</div></section>
<p class="note"><b>${t.noteT}</b>${esc(t.note)}</p>
</main></body></html>`;
}

mkdirSync(resolve(root, "public/cv"), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
for (const l of ["en", "ar"]) {
  await page.setContent(html(l), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const out = `public/cv/Deaa-Alasad-CV-${l.toUpperCase()}.pdf`;
  await page.pdf({ path: resolve(root, out), format: "A4", printBackground: true, preferCSSPageSize: true });
  if (process.env.CV_PNG) await page.setViewportSize({ width: 794, height: 1123 }), await page.screenshot({ path: `${process.env.CV_PNG}-${l}.png` });
  console.log("wrote", out);
}
await browser.close();
