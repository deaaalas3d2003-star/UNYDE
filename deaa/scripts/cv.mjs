// Renders DEAA's CV as two A4 PDFs (English and Arabic) from HTML with the
// site's own fonts, using the Playwright Chromium on the machine.
// Every line comes from what DEAA gave for the site (src/i18n, src/config):
// add nothing here that is not on the site.
// Usage: node scripts/cv.mjs   →  public/cv/DEAA-CV-en.pdf, public/cv/DEAA-CV-ar.pdf
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const b64 = (p) => readFileSync(resolve(root, p)).toString("base64");
const font = (p) => `url(data:font/woff2;base64,${b64(p)}) format("woff2")`;
// The same portrait as the home page (background removed, face untouched).
// Scaled down for print (about 600 px across the 60 mm box), good enough for print.
const sharp = require("sharp");
const small = await sharp(resolve(root, "public/assets/portrait/deaa-cutout.png")).resize(640).webp({ quality: 88 }).toBuffer();
const photo = `data:image/webp;base64,${small.toString("base64")}`;

// The portfolio address printed on the CV: the same one the card's QR uses.
const siteSrc = readFileSync(resolve(root, "src/config/site.ts"), "utf8");
const portfolio = siteSrc.match(/qrUrl:\s*"([^"]+)"/)[1];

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
      ["Email", contact.email],
      ["WhatsApp", contact.phone],
      ["Instagram", contact.instagram],
      ["Portfolio", portfolio],
    ],
    langsT: "Languages",
    langs: [
      ["Arabic", "Native"],
      ["English", "Good"],
    ],
    skillsT: "Skills",
    skills: ["Graphic Design", "Typography", "Composition", "Blender", "3D Visualization", "Motion Design", "Video Editing"],
    profileT: "Profile",
    profile:
      "Third-year Hotel Management student at The Hashemite University with a year and a half in Food & Beverage at Geneva Hotel, a four-star hotel. Alongside my studies I make 3D films and posters, I’m building an app for university students, and I’m learning AI automation. Open to learning and training opportunities.",
    expT: "Experience",
    exp: [["Food & Beverage", "Geneva Hotel · four-star", "1.5 years"]],
    eduT: "Education",
    edu: [["Bachelor’s in Hotel Management", "The Hashemite University", "Year 3 · in progress"]],
    workT: "Personal work",
    work: [
      ["3D films", "Toyota Supra, Ford Mustang, Mercedes-AMG"],
      ["3D still", "Porsche RWB"],
      ["3D posters and portraits", "Seven pieces, on the portfolio"],
      ["My first app", "For university students · in progress"],
    ],
    note: "Personal 3D work, not commissioned by or affiliated with the brands shown.",
  },
  ar: {
    dir: "rtl",
    role: "فنان ثلاثي الأبعاد · مصمم جرافيك",
    sub: "طالب إدارة فنادق · متاح للتعلّم والتدريب",
    personal: "معلومات شخصية",
    details: [
      ["الإقامة", "عمّان، الأردن"],
      ["العمر", "٢٣"],
      ["الطول", "١٨٣ سم"],
      ["الوزن", "٦٠ كغ"],
    ],
    contactT: "التواصل",
    contact: [
      ["البريد", contact.email],
      ["واتساب", contact.phone],
      ["إنستغرام", contact.instagram],
      ["معرض الأعمال", portfolio],
    ],
    langsT: "اللغات",
    langs: [
      ["العربية", "اللغة الأم"],
      ["الإنجليزية", "جيدة"],
    ],
    skillsT: "المهارات",
    skills: ["التصميم الجرافيكي", "الطباعة والخطوط", "التكوين", "Blender", "التصوّر ثلاثي الأبعاد", "التصميم الحركي", "مونتاج الفيديو"],
    profileT: "نبذة",
    profile:
      "طالب بكالوريوس سنة ثالثة في الجامعة الهاشمية بتخصص إدارة الفنادق، وعملت سنة ونصف في قسم الطعام والشراب في فندق جنيفا، فندق أربع نجوم. إلى جانب دراستي أصنع أفلاماً وبوسترات ثلاثية الأبعاد، وأبني تطبيقاً لطلاب الجامعات، وأتعلّم أتمتة الذكاء الاصطناعي. متاح لفرص التعلّم والتدريب.",
    expT: "الخبرة",
    exp: [["الطعام والشراب", "فندق جنيفا · أربع نجوم", "سنة ونصف"]],
    eduT: "التعليم",
    edu: [["بكالوريوس إدارة الفنادق", "الجامعة الهاشمية", "سنة ثالثة · قيد الدراسة"]],
    workT: "أعمال شخصية",
    work: [
      ["أفلام ثلاثية الأبعاد", "Toyota Supra، Ford Mustang، Mercedes-AMG"],
      ["صورة ثلاثية الأبعاد", "Porsche RWB"],
      ["بوسترات وبورتريهات ثلاثية الأبعاد", "سبعة أعمال في معرض الأعمال"],
      ["تطبيقي الأول", "لطلاب الجامعات · قيد العمل"],
    ],
    note: "أعمال ثلاثية الأبعاد شخصية، غير مكلّف بها من العلامات التجارية الظاهرة ولا مرتبطة بها.",
  },
};

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const rows = (list) => list.map(([a, b, c]) => `<div class="row"><div><b>${esc(a)}</b><span>${esc(b)}</span></div>${c ? `<em>${esc(c)}</em>` : ""}</div>`).join("");
const pairs = (list) => list.map(([a, b]) => `<div class="pair"><span>${esc(a)}</span><b dir="auto">${esc(b)}</b></div>`).join("");

function html(l) {
  const t = text[l];
  return `<!doctype html><html lang="${l}" dir="${t.dir}"><head><meta charset="utf-8"><title>DEAA — CV</title><style>
@font-face{font-family:Inter;src:${font("src/fonts/inter-var.woff2")};font-weight:100 900}
@font-face{font-family:Display;src:${font("src/fonts/bodoni-moda.woff2")};font-weight:400 900}
@font-face{font-family:Plex;src:${font("src/fonts/plex-arabic-400.woff2")};font-weight:400}
@font-face{font-family:Plex;src:${font("src/fonts/plex-arabic-700.woff2")};font-weight:700}
@page{size:A4;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{width:210mm;height:297mm;font-family:${l === "ar" ? "Plex,Inter" : "Inter"};font-size:10pt;line-height:1.5;color:#161616;display:grid;grid-template-columns:68mm 1fr}
aside{background:#141414;color:#eee;padding:14mm 9mm}
main{padding:14mm 12mm}
.photo{width:100%;aspect-ratio:1;border-radius:3mm;background:url(${photo}) center 18%/118% no-repeat,radial-gradient(circle at 50% 35%,#8a8a8a,#3a3a3a);margin-bottom:8mm}
h1{font-family:Display;font-weight:400;font-size:44pt;line-height:.9;letter-spacing:.01em;margin-bottom:3mm}
.role{font-size:12.5pt;font-weight:600;margin-bottom:1mm}
.sub{color:#555;margin-bottom:9mm}
h2{font-family:${l === "ar" ? "Plex" : "Inter"};font-size:${l === "ar" ? "10.5pt" : "8pt"};font-weight:${l === "ar" ? 700 : 600};line-height:1.6;letter-spacing:${l === "ar" ? "0" : ".16em"};text-transform:uppercase;margin:0 0 3mm;color:inherit;opacity:.75}
aside h2{margin-top:7mm}
aside h2:first-of-type{margin-top:0}
section{margin-bottom:7mm}
.pair{display:flex;flex-direction:column;margin-bottom:2.4mm}
.pair span{font-size:8pt;opacity:.6}
.pair b{font-weight:500;word-break:break-all;text-align:${l === "ar" ? "right" : "left"}}
.tags{display:flex;flex-wrap:wrap;gap:1.6mm}
.tags span{border:1px solid rgba(255,255,255,.3);border-radius:10mm;padding:.6mm 2.6mm;font-size:8.5pt}
.row{display:flex;justify-content:space-between;gap:4mm;padding:2.4mm 0;border-top:1px solid #ddd}
.row:last-child{border-bottom:1px solid #ddd}
.row div{display:flex;flex-direction:column}
.row b{font-weight:600}
.row span{color:#555}
.row em{font-style:normal;color:#555;white-space:nowrap}
p.profile{color:#333}
.note{font-size:8pt;color:#777;margin-top:2mm}
</style></head><body>
<aside>
<div class="photo" role="img" aria-label="DEAA"></div>
<h2>${t.personal}</h2>${pairs(t.details)}
<h2>${t.contactT}</h2>${pairs(t.contact)}
<h2>${t.langsT}</h2>${pairs(t.langs)}
<h2>${t.skillsT}</h2><div class="tags">${t.skills.map((s) => `<span>${esc(s)}</span>`).join("")}</div>
</aside>
<main>
<h1 dir="ltr" style="text-align:${l === "ar" ? "right" : "left"}">DEAA</h1>
<p class="role">${t.role}</p><p class="sub">${t.sub}</p>
<section><h2>${t.profileT}</h2><p class="profile">${esc(t.profile)}</p></section>
<section><h2>${t.expT}</h2>${rows(t.exp)}</section>
<section><h2>${t.eduT}</h2>${rows(t.edu)}</section>
<section><h2>${t.workT}</h2>${rows(t.work)}<p class="note">${t.note}</p></section>
</main></body></html>`;
}

mkdirSync(resolve(root, "public/cv"), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
for (const l of ["en", "ar"]) {
  await page.setContent(html(l), { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const out = `public/cv/DEAA-CV-${l}.pdf`;
  await page.pdf({ path: resolve(root, out), format: "A4", printBackground: true, preferCSSPageSize: true });
  if (process.env.CV_PNG) await page.setViewportSize({ width: 794, height: 1123 }), await page.screenshot({ path: `${process.env.CV_PNG}-${l}.png` });
  console.log("wrote", out);
}
await browser.close();
