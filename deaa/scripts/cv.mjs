// Renders DEAA's CV as two A4 PDFs (English and Arabic) from HTML with the
// site's own fonts, using the Playwright Chromium on the machine.
// Every fact comes from what DEAA gave (src/i18n, src/config, the Geneva
// experience certificate). The experience points describe that job's duties:
// no numbers, results or titles that were not given.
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
    name: "Deaa Alasad",
    role: "Hotel Management Student · 3D Artist & Graphic Designer",
    profileT: "About me",
    profile:
      "Third-year Hotel Management student at The Hashemite University with hands-on Food & Beverage experience at Geneva Hotel, a four-star hotel in Amman. Guest-focused, quick to learn and at ease in a team. Alongside my studies I create 3D films and posters, work in Blender, I’m building an app for university students and I’m learning AI automation. Open to training and work in hospitality and design.",
    contactT: "Contact",
    contact: [
      ["phone", contact.phone, links.whatsapp],
      ["mail", contact.email, links.email],
      ["insta", contact.instagram, links.instagram],
      ["web", portfolio, links.site],
      ["pin", "Amman, Jordan"],
    ],
    skillsT: "Skills",
    skills: [
      ["Hospitality", ["Customer Service", "Food & Beverage Service", "Teamwork", "Communication", "Fast Learner"]],
      ["Creative & digital", ["3D Design", "Blender", "Graphic Design", "AI"]],
    ],
    langsT: "Languages",
    langs: [["Arabic", "Native"], ["English", "Good"]],
    personalT: "Personal details",
    personal: [["Age", "23"], ["Height", "183 cm"], ["Weight", "60 kg"]],
    eduT: "Education",
    edu: [{ when: "2024 – 2028 (expected)", what: "The Hashemite University", sub: "Bachelor’s in Hotel Management · third year" }],
    expT: "Experience",
    exp: [
      {
        when: "Aug 2025 – Oct 2026",
        what: "Food & Beverage",
        sub: "Geneva Hotel · four-star · Amman",
        points: [
          "Welcomed and served guests in the hotel’s Food & Beverage service.",
          "Took orders and served food and drinks to the hotel’s service standards.",
          "Set up and reset tables, and kept the service areas clean and ready.",
          "Worked with the kitchen and the service team to keep service smooth and on time.",
        ],
      },
    ],
    workT: "Personal projects",
    work: [
      { when: "3D films", what: "Toyota Supra · Ford Mustang · Mercedes\u2011AMG", sub: "Short car films, on my portfolio" },
      { when: "3D stills", what: "Porsche RWB · seven posters and portraits", sub: "On my portfolio" },
      { when: "In progress", what: "An app for university students", sub: "My first app · learning AI automation alongside it" },
    ],
    qrT: "Scan to see my work",
    note: "Personal 3D work, not commissioned by or affiliated with the brands shown.",
  },
  ar: {
    dir: "rtl",
    name: "ضياء الأسعد",
    role: "طالب إدارة فنادق · فنان ثلاثي الأبعاد ومصمم جرافيك",
    profileT: "عنّي",
    profile:
      "طالب سنة ثالثة في إدارة الفنادق في الجامعة الهاشمية، ولدي خبرة عملية في قسم الطعام والشراب في فندق جنيفا، فندق أربع نجوم في عمّان. أهتم بخدمة الضيوف، وأتعلّم بسرعة، وأرتاح في العمل ضمن فريق. إلى جانب دراستي أصنع أفلاماً وبوسترات ثلاثية الأبعاد وأعمل على Blender، وأبني تطبيقاً لطلاب الجامعات، وأتعلّم أتمتة الذكاء الاصطناعي. متاح للتدريب والعمل في الضيافة والتصميم.",
    contactT: "التواصل",
    contact: [
      ["phone", contact.phone, links.whatsapp],
      ["mail", contact.email, links.email],
      ["insta", contact.instagram, links.instagram],
      ["web", portfolio, links.site],
      ["pin", "عمّان، الأردن"],
    ],
    skillsT: "المهارات",
    skills: [
      ["الضيافة", ["خدمة العملاء", "خدمة الطعام والشراب", "العمل الجماعي", "التواصل", "سرعة التعلّم"]],
      ["الإبداع والتقنية", ["التصميم ثلاثي الأبعاد", "Blender", "التصميم الجرافيكي", "الذكاء الاصطناعي"]],
    ],
    langsT: "اللغات",
    langs: [["العربية", "اللغة الأم"], ["الإنجليزية", "جيدة"]],
    personalT: "معلومات شخصية",
    personal: [["العمر", "23"], ["الطول", "183 سم"], ["الوزن", "60 كغ"]],
    eduT: "التعليم",
    edu: [{ when: "2024 – 2028 (متوقع)", what: "الجامعة الهاشمية", sub: "بكالوريوس إدارة الفنادق · السنة الثالثة" }],
    expT: "الخبرة",
    exp: [
      {
        when: "08/2025 – 10/2026",
        what: "الطعام والشراب",
        sub: "فندق جنيفا · أربع نجوم · عمّان",
        points: [
          "استقبال الضيوف وخدمتهم في قسم الطعام والشراب في الفندق.",
          "أخذ الطلبات وتقديم الطعام والمشروبات وفق معايير الخدمة في الفندق.",
          "تجهيز الطاولات وإعادة ترتيبها، والحفاظ على نظافة أماكن الخدمة وجاهزيتها.",
          "التنسيق مع فريق المطبخ والخدمة لتكون الخدمة سلسة وفي وقتها.",
        ],
      },
    ],
    workT: "مشاريع شخصية",
    work: [
      { when: "أفلام ثلاثية الأبعاد", what: "Toyota Supra · Ford Mustang · Mercedes\u2011AMG", sub: "أفلام قصيرة للسيارات، في معرض أعمالي" },
      { when: "صور ثلاثية الأبعاد", what: "Porsche RWB · سبعة بوسترات وبورتريهات", sub: "في معرض أعمالي" },
      { when: "قيد العمل", what: "تطبيق لطلاب الجامعات", sub: "تطبيقي الأول · وأتعلّم أتمتة الذكاء الاصطناعي إلى جانبه" },
    ],
    qrT: "امسح لمشاهدة أعمالي",
    note: "أعمال ثلاثية الأبعاد شخصية، غير مكلّف بها من العلامات التجارية الظاهرة ولا مرتبطة بها.",
  },
};

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
// Small line icons, drawn here (no icon font).
const I = {
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
  phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  insta: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8"/>',
  web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  lang: '<path d="M4 5h9M8.5 3v2M6 5c.5 3 2.5 5.5 5 7M11 5c-.5 3-3 6-6 7.5M13 21l4-10 4 10M14.5 17.5h5"/>',
  id: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="11" r="2.5"/><path d="M5.5 17c.5-2 2-3 3.5-3s3 1 3.5 3M15 9h3M15 13h3"/>',
  cap: '<path d="m2 9 10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6"/>',
  case: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  cube: '<path d="m12 2 9 5v10l-9 5-9-5V7z"/><path d="m3 7 9 5 9-5M12 12v10"/>',
};
const icon = (k) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const head = (k, title) => `<h2>${icon(k)}<span>${esc(title)}</span><i></i></h2>`;
const tl = (list) =>
  `<ol class="tl">${list
    .map(
      (e) =>
        `<li><span class="tl__when">${esc(e.when).replace(/[\d/]+ – [\d/]+/, (m) => "\u2066" + m + "\u2069")}</span><b>${esc(e.what)}</b><span class="tl__sub">${esc(e.sub)}</span>${
          e.points ? `<ul>${e.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : ""
        }</li>`,
    )
    .join("")}</ol>`;
const rows = (list) => list.map(([a, b]) => `<div class="row"><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join("");

function html(l) {
  const t = text[l];
  const ar = l === "ar";
  const sans = ar ? "Plex,Inter" : "Inter";
  return `<!doctype html><html lang="${l}" dir="${t.dir}"><head><meta charset="utf-8"><title>${t.name} — CV</title><style>
@font-face{font-family:Inter;src:${font("src/fonts/inter-var.woff2")};font-weight:100 900}
@font-face{font-family:Plex;src:${font("src/fonts/plex-arabic-400.woff2")};font-weight:400}
@font-face{font-family:Plex;src:${font("src/fonts/plex-arabic-700.woff2")};font-weight:700}
@font-face{font-family:Playfair;src:${font("scripts/fonts/playfair-display-700.woff2")};font-weight:700}
@font-face{font-family:Kufi;src:${font("src/fonts/reem-kufi-arabic.woff2")};font-weight:400 700}
@page{size:A4;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
body{width:210mm;height:297mm;overflow:hidden;font-family:${sans};font-size:8.7pt;line-height:${ar ? 1.55 : 1.45};color:#1a1a1a;display:grid;grid-template-columns:80mm 1fr}
svg.ic{width:4mm;height:4mm;flex:none;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
h2{display:flex;align-items:center;gap:2.6mm;font-family:${ar ? "Plex" : "Inter"};font-weight:700;font-size:${ar ? "11.5pt" : "10.5pt"};letter-spacing:${ar ? "0" : ".16em"};text-transform:uppercase;margin-bottom:3mm}
h2 i{flex:1;height:.3mm;background:currentColor;opacity:.55;margin-inline-start:1mm}
aside{background:#fff;padding:11mm 9mm 9mm;display:flex;flex-direction:column;gap:5.5mm}
.photo{position:relative;height:60mm;flex:none;background:#0e0e0e;overflow:hidden}
.photo img{position:absolute;left:50%;bottom:0;height:72mm;transform:translateX(-50%)}
aside p{color:#3a3a3a;text-align:justify}
.contact a,.contact div{display:flex;align-items:center;gap:2.4mm;color:#1a1a1a;text-decoration:none;padding:.8mm 0;word-break:break-all}
.contact svg.ic{width:3.6mm;height:3.6mm}
.group b{display:block;font-weight:700;margin:0 0 1mm}
.group + .group{margin-top:2.4mm}
.group ul{list-style:none;display:flex;flex-wrap:wrap;gap:1.4mm}
.group li{border:1px solid #cfcfcf;border-radius:1mm;padding:.4mm 1.8mm;font-size:8.2pt}
.row{display:flex;justify-content:space-between;padding:.7mm 0;border-bottom:1px solid #e4e4e4}
.row span{color:#666}
.row b{font-weight:600}
main{background:#0e0e0e;color:#e9e9e9;padding:14mm 11mm 10mm;display:flex;flex-direction:column}
.name{font-family:${ar ? "Kufi" : "Playfair"};font-weight:${ar ? 600 : 700};font-size:${ar ? "36pt" : "34pt"};line-height:${ar ? 1.2 : 1.02};color:#fff}
.role{font-size:${ar ? "11pt" : "10.5pt"};color:#cfcfcf;margin:2.5mm 0 9mm}
main h2{color:#fff}
main section{margin-bottom:7mm}
.tl{list-style:none;position:relative;padding-inline-start:6mm}
.tl > li{position:relative;padding-bottom:5mm}
.tl > li:last-child{padding-bottom:0}
.tl > li::before{content:"";position:absolute;inset-inline-start:-6mm;top:1.2mm;width:2.2mm;height:2.2mm;margin-inline-start:-.35mm;border-radius:50%;background:#fff}
.tl > li::after{content:"";position:absolute;inset-inline-start:-5.05mm;top:3.4mm;bottom:.2mm;width:.3mm;background:#fff;opacity:.75}
.tl > li:last-child::after{bottom:1mm}
.tl__when{display:block;color:#bdbdbd;font-size:8.4pt}
.tl b{display:block;color:#fff;font-weight:700;font-size:${ar ? "10pt" : "9.6pt"};letter-spacing:${ar ? 0 : ".04em"};text-transform:uppercase}
.tl__sub{display:block;color:#d6d6d6;font-weight:500}
.tl ul{margin-top:1.4mm;padding-inline-start:4mm;color:#c9c9c9}
.tl ul li{margin-bottom:.6mm}
.cols{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm}
.cols div{border:1px solid rgba(255,255,255,.18);border-radius:1mm;padding:2mm 3mm}
.cols span{display:block;color:#a8a8a8;font-size:8pt}
.cols b{color:#fff;font-size:11pt;font-weight:700}
.foot{margin-top:auto;display:flex;align-items:center;gap:4mm}
.qr{display:flex;align-items:center;gap:3.5mm;text-decoration:none;color:#cfcfcf}
.qr__code{flex:none;width:20mm;height:20mm;padding:1.5mm;background:#fff;border-radius:1mm}
.qr__code svg{display:block;width:100%;height:100%}
.qr b{display:block;color:#fff;font-weight:700;font-size:9pt;margin-bottom:.5mm}
.note{font-size:7.4pt;color:#8a8a8a;margin-top:4mm}
</style></head><body>
<aside>
<div class="photo"><img src="${photo}" alt="${t.name}"></div>
<section>${head("user", t.profileT)}<p>${esc(t.profile)}</p></section>
<section class="contact">${head("phone", t.contactT)}${t.contact
    .map(([k, v, href]) => (href ? `<a href="${href}">${icon(k)}<span dir="ltr">${esc(v)}</span></a>` : `<div>${icon(k)}<span>${esc(v)}</span></div>`))
    .join("")}</section>
<section>${head("star", t.skillsT)}${t.skills.map(([g, list]) => `<div class="group"><b>${esc(g)}</b><ul>${list.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("")}</section>
<section>${head("lang", t.langsT)}${rows(t.langs)}</section>
</aside>
<main>
<div class="name">${t.name}</div>
<div class="role">${esc(t.role)}</div>
<section>${head("cap", t.eduT)}${tl(t.edu)}</section>
<section>${head("case", t.expT)}${tl(t.exp)}</section>
<section>${head("cube", t.workT)}${tl(t.work)}</section>
<section class="personal">${head("id", t.personalT)}<div class="cols">${t.personal.map(([a, b]) => `<div><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join("")}</div></section>
<div class="foot"><a class="qr" href="${links.site}"><span class="qr__code">${qrSvg}</span><span><b>${esc(t.qrT)}</b><span dir="ltr">${esc(portfolio)}</span></span></a></div>
<p class="note">${esc(t.note)}</p>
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
