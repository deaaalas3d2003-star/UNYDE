/*
 * UNYDE interactive prototype v6. Plain script, no build step.
 * Reads demo data from window.UNYDE_DATA and text from window.UNYDE_I18N.
 * All state stays in this browser (localStorage); nothing is sent anywhere.
 */
{
const D = window.UNYDE_DATA, I = window.UNYDE_I18N, C = D.courses;
const KEY = "unyde-demo-v2";
const app = document.getElementById("app");

/* ── state ─────────────────────────────────────────────────────────────── */
function fresh(lang) {
  return {
    entered: false, remember: true, lang: lang || "ar", theme: "dark", role: "student",
    name: "Demo Student", sid: "2026001", headline: "", bio: "", spec: "hm", year: 3,
    done: { hm: [...D.specs.hm.completed], ba: [...D.specs.ba.completed] },
    recent: [], chats: {}, read: [], aiLang: "auto",
    notif: { inapp: true, email: true, push: false },
    posts: [], helpful: {}, saved: {}, comments: {}, accepted: {}, hidden: [],
    joined: ["uni", "fac", "hm", "ba", "careers", "study"], dms: {}, reqs: {}, convRead: {}, newConvs: [], ach: [],
    privacy: { profile: "university", messages: "courses", courses: true, progress: false, online: false, receipts: false, cross: false },
    // v3
    onboarded: false, fontSize: "normal", focus: false, cards: {}, days: [], exam: {}, nextSem: null, askN: {},
    rooms: [], roomMsgs: {}, partner: { on: false, course: "", slots: [] }, listings: [], sold: {}, removedL: [],
    going: {}, remind: {}, localNotifs: [], projects: [], projTasks: {}, faq: [], votes: {}, reported: [],
    // v4 design
    v: 6, accent: "blue", season: "none", digits: "latn", contrast: false, spacing: false, sound: false, haptics: true, act: {}, cover: 0, react: {},
    home: { order: ["continue", "today", "stories", "tools", "lecture", "progress", "week", "word", "day", "comms"], hide: [], size: {} },
    // v5
    last: null, voice: false, digest: false, quiet: { on: false, from: "22:00", to: "07:00" }, offline: [], readable: false, icon: "grad",
    cnt: {}, todayPlan: null, goal: 5, goalMet: {}, examDismiss: {}, helped: {}, tips: [], mentor: { want: false, give: false }, mreq: {}, badges: {},
    pomo: null, pomoMin: false, myCards: [], mySched: [], kday: {}, word: null, letter: null, frame: "none", tod: true, specTint: true, swipe: true
  };
}
function mergeHome(h, def) { if (!h?.order) return def; const order = [...def.order.filter((k) => !h.order.includes(k) && ["continue", "today"].includes(k)), ...h.order.filter((k) => def.order.includes(k))]; for (const k of def.order) if (!order.includes(k)) order.push(k); return { order, hide: (h.hide || []).filter((k) => def.order.includes(k)), size: { ...(h.size || {}) } }; }
let S = fresh();
const load = (s) => { const f = fresh(); return { ...f, ...s, privacy: { ...f.privacy, ...(s.privacy || {}) }, notif: { ...f.notif, ...(s.notif || {}) }, partner: { ...f.partner, ...(s.partner || {}) }, home: mergeHome(s.home, f.home), quiet: { ...f.quiet, ...(s.quiet || {}) }, mentor: { ...f.mentor, ...(s.mentor || {}) }, cnt: { ...(s.cnt || {}) }, ...(s.v >= 5 ? {} : { v: 5, accent: "blue", theme: "dark" }) }; };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.done) S = load(s); } catch {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }

// view-only state (not saved)
let DRAWER = null, FILTER = "all", PLANVIEW = "map", CF = "all", SQ = "", EDIT = false, NOTIF = false;
let MODAL = null, MENU = null, POP = null, VIEWAS = false, FEEDF = "all", MSGQ = "", LASTV = "";
let AUTH = { err: null, loading: false, show: false, id: "" };
const CHAT = {}, DRAFT = {}, DMDRAFT = {}, P = {}, MATCH = {}, OPEN = new Set(), IMG = {};
let SKEL = false; // brief skeleton feed right after entering
let COMP = null; // composer draft
const Z = { x: 0, y: 0, k: 1, key: "" };

/* ── helpers ───────────────────────────────────────────────────────────── */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const ic = (n) => `<i data-lucide="${n}" aria-hidden="true"></i>`;
function lookup(lang, path) { return path.split(".").reduce((o, k) => (o == null ? o : o[k]), I[lang]); }
function t(path, p = {}, lang = S.lang) {
  let v = lookup(lang, path);
  if (v == null) v = lookup("en", path);
  if (typeof v !== "string") return v ?? path;
  return v.replace(/\{(\w+)\}/g, (_, k) => (p[k] ?? ""));
}
const ar = () => S.lang === "ar";
const cname = (c, lang = S.lang) => C[c][lang].name;
const cdesc = (c) => C[c][S.lang].desc;
const chname = (c, i, lang = S.lang) => C[c].ch[i][lang === "ar" ? 1 : 0];
const spec = () => D.specs[S.spec];
const specName = (k = S.spec) => D.specs[k][S.lang];
const doneSet = () => new Set(S.done[S.spec]);
const L = (o) => (o == null ? "" : typeof o === "string" ? o : o[S.lang] ?? o.en);
const levelName = () => t("yearOrdinal")[S.year - 1];
const initials = (n) => n.replace(/^(Dr\.|د\.)\s*/, "").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "U";
const lc = (c) => c.toLowerCase();
const inPlan = (c) => spec().courses.includes(c);

function st(code, ds = doneSet()) {
  if (ds.has(code)) return "done";
  return (C[code].pre || []).every((g) => g.some((x) => ds.has(x))) ? "open" : "locked";
}
const stIcon = { done: "check-circle-2", open: "circle-dot", locked: "lock" };
const badge = (s) => `<span class="badge b-${s}">${ic(stIcon[s])}${t("status." + s)}</span>`;
const dependents = (code) => spec().courses.filter((c) => (C[c].pre || []).some((g) => g.includes(code)));
const isElective = (c) => spec().electives.includes(c);

function stats() {
  const ds = doneSet(), by = { university: [0, 0], faculty: [0, 0], major: [0, 0] }, n = { done: 0, open: 0, locked: 0 };
  let total = 0, doneCr = 0;
  for (const c of spec().courses) {
    const x = C[c], s = st(c, ds);
    total += x.cr; by[x.cat][1] += x.cr; n[s]++;
    if (s === "done") { doneCr += x.cr; by[x.cat][0] += x.cr; }
  }
  return { total, doneCr, by, n, pct: Math.round((doneCr / total) * 100) };
}
// courses of the current semester: available courses that have a demo timetable, else the first available ones
function current() {
  const ds = doneSet(), open = spec().courses.filter((c) => st(c, ds) === "open");
  const withTime = open.filter((c) => D.schedule.some((s) => s.code === c));
  return (withTime.length ? withTime : open).slice(0, 5);
}

function toast(msg) {
  document.querySelector(".toast")?.remove();
  const el = document.createElement("div");
  el.className = "toast"; el.setAttribute("role", "status"); el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

function ring(pct, size = 132, stroke = 12, color = "var(--cyan)", track = "rgb(255 255 255/.22)") {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return `<svg viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${stroke}"/><circle class="ring-v" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${(c * pct) / 100} ${c}"/></svg>`;
}

let LOGOID = 0;
const LOGO_ = () => { const id = "lg" + ++LOGOID; return `<svg viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${S.icon === "light" ? "#24428F" : "#E3F1F8"}"/><stop offset="1" stop-color="${S.icon === "light" ? "#63A7D4" : "#63A7D4"}"/></linearGradient></defs><rect width="40" height="40" rx="12" fill="${S.icon === "light" ? "#FFFFFF" : "#0B1521"}"/><rect x=".5" y=".5" width="39" height="39" rx="11.5" fill="none" stroke="${S.icon === "light" ? "#E3F1F8" : "#3A5C8C"}"/><path d="M12.5 11v9.5a7.5 7.5 0 0 0 15 0V11" fill="none" stroke="${S.icon === "mono" ? "#FFFFFF" : `url(#${id})`}" stroke-width="4.2" stroke-linecap="round"/><path d="M30 5.5l1.1 2.4 2.4 1.1-2.4 1.1L30 12.5l-1.1-2.4-2.4-1.1 2.4-1.1z" fill="#63A7D4"/></svg>`; };
const logo = (href = "#home") => `<a class="logo" href="${href}" aria-label="UNYDE">${LOGO_()}<span>UNYDE</span></a>`;

/* ── people & time ─────────────────────────────────────────────────────── */
const ME = "me", MEPROF = "meprof", PROFC = ["HM301", "HM302"];
const myId = () => (S.role === "prof" ? MEPROF : ME);
function person(id) {
  if (id === ME) return { id, role: "student", hue: 226, uni: "home", spec: S.spec, year: S.year, name: S.name, title: S.headline || `${specName()} · ${levelName()}`, bio: S.bio, messages: S.privacy.messages, ach: S.ach };
  if (id === MEPROF) return { id, role: "prof", hue: 222, uni: "home", name: { en: "Demo Professor", ar: "أستاذ تجريبي" }, title: { en: "Teaches HM301 and HM302 (demo)", ar: "يدرّس HM301 و HM302 (تجريبي)" }, teaches: PROFC, ach: [] };
  return { id, ...D.people[id] };
}
const pname = (id) => L(person(id).name);
const av = (id, cls = "") => { const p = person(id), n = hashN(id + "av"); return `<span class="av ${cls}${id === myId() && S.frame && S.frame !== "none" && frameOn(S.frame) ? " fr-" + S.frame : ""}" style="--h:${(p.hue + (n % 70)) % 360};--x:${20 + (n % 60)}%;--y:${15 + ((n >> 3) % 60)}%;--r:${n % 360}deg;${avCols(id)}" aria-hidden="true">${esc(initials(pname(id)))}</span>`; };
function roleBadge(id) {
  const p = person(id);
  let b = p.role === "prof" ? `<span class="badge b-prof">${ic("graduation-cap")}${t("role.prof")}</span>` : "";
  if (p.uni === "b") b += `<span class="badge b-plain">${esc(L(D.otherUni))}</span>`;
  return b;
}
const hoursAgo = (x) => (x.ts ? (Date.now() - x.ts) / 36e5 : x.ago);
function ago(h) {
  if (h < 1 / 60) return t("ago.now");
  if (h < 1) return t("ago.m", { n: Math.round(h * 60) });
  if (h < 24) return t("ago.h", { n: Math.round(h) });
  return t("ago.d", { n: Math.round(h / 24) });
}

/* ── communities ───────────────────────────────────────────────────────── */
function courseComm(code) {
  const seed = [...code].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  return { id: lc(code), kind: "course", code, icon: "book-open", members: 24 + (seed % 60), name: { en: cname(code, "en"), ar: cname(code, "ar") }, desc: { en: t("comm.courseDesc", { c: cname(code, "en") }, "en"), ar: t("comm.courseDesc", { c: cname(code, "ar") }, "ar") } };
}
function comm(id) {
  const c = D.communities.find((x) => x.id === id);
  if (c) return c;
  const code = id.toUpperCase();
  return C[code] ? courseComm(code) : null;
}
const myCourseComms = () => spec().courses.filter((c) => st(c) !== "locked").map((c) => lc(c));
const isMember = (id) => { const c = comm(id); if (!c) return false; return c.kind === "course" ? S.role === "prof" ? PROFC.includes(c.code) || inPlan(c.code) : inPlan(c.code) && st(c.code) !== "locked" : S.joined.includes(id); };

/* ── posts ─────────────────────────────────────────────────────────────── */
function allPosts() {
  return [...S.posts, ...D.posts].filter((p) => !S.hidden.includes(p.id)).sort((a, b) => hoursAgo(a) - hoursAgo(b));
}
const ptext = (p) => p.text ?? L(p);
const commentsOf = (p) => [...(p.comments || []), ...(S.comments[p.id] || [])];
const acceptedOf = (p) => S.accepted[p.id] ?? p.accepted;
const helpfulN = (p) => (p.helpful || 0) + (S.helpful[p.id] ? 1 : 0);
const postById = (id) => allPosts().find((p) => p.id === id) || [...S.posts, ...D.posts].find((p) => p.id === id);
const visible = (p) => p.by === ME || p.by === MEPROF || isMember(p.comm);

const artMap = {
  poster: ["#24428F", "#63A7D4", "concierge-bell", { en: "Hospitality Day", ar: "يوم الضيافة" }],
  study: ["#3A5C8C", "#24428F", "library", { en: "Statistics revision", ar: "مراجعة الإحصاء" }]
};
function art(key) {
  const [a, b, icon, cap] = artMap[key] || artMap.poster;
  return `<div class="art" style="--a:${a};--b:${b}" role="img" aria-label="${esc(L(cap))}"><span class="art-ic">${ic(icon)}</span><b>${esc(L(cap))}</b><span class="art-tag">${t("demo")}</span></div>`;
}
const achIcon = { cert: "badge-check", award: "trophy", project: "folder-kanban", intern: "briefcase", volunteer: "heart-handshake" };
function achCard(a, note = true, share = "") {
  return `<div class="achc"><span class="achc-ic">${ic(achIcon[a.kind] || "award")}</span><div><b>${esc(L(a.title))}</b><small>${esc(t("comp.kinds." + a.kind))}${a.org && L(a.org) ? " · " + esc(L(a.org)) : ""}${a.year ? " · " + a.year : ""}</small>${note ? `<small class="self">${ic("info")}${t("post.selfReported")}</small>` : ""}${share ? `<button class="link share" data-act="shareach" data-arg="${share}">${ic("image-down")}${t("share.btn")}</button>` : ""}</div></div>`;
}
const typeIcon = { question: "circle-help", achievement: "award", photo: "image", announcement: "megaphone", post: "message-square", poll: "bar-chart-3" };

function commentHTML(p, cm, acc) {
  const isProf = person(cm.by).role === "prof", isAcc = acc === cm.id;
  const canAccept = p.type === "question" && p.by === myId() && !isAcc;
  return `<div class="cm ${isAcc ? "acc" : ""} ${isProf ? "prof" : ""}">${av(cm.by, "sm")}<div class="cm-b">
    <div class="cm-h"><a href="#u-${cm.by}">${esc(pname(cm.by))}</a>${roleBadge(cm.by)}<small>${ago(hoursAgo(cm))}</small></div>
    ${isAcc ? `<span class="tag ok">${ic("check-circle-2")}${t("post.accepted")}</span>` : isProf && p.type === "question" ? `<span class="tag prof">${ic("graduation-cap")}${t("post.profAnswer")}</span>` : ""}${helpedTag(cm)}
    <p>${esc(cm.text ?? L(cm))}</p>
    ${canAccept ? `<button class="link" data-act="accept" data-arg="${p.id}|${cm.id}">${ic("check")}${t("post.accept")}</button>` : ""}${helpedBtn(p, cm)}</div></div>`;
}

function postHTML(p) {
  const cmts = commentsOf(p), acc = acceptedOf(p), isQ = p.type === "question";
  const open = OPEN.has(p.id), c = comm(p.comm);
  // questions show the accepted or professor answer first
  const sorted = [...cmts].sort((a, b) => (b.id === acc) - (a.id === acc) || (person(b.by).role === "prof") - (person(a.by).role === "prof"));
  const shown = open ? sorted : sorted.slice(0, isQ ? 1 : 0);
  const mine = p.by === myId();
  const img = p.type === "photo" ? (p.art ? art(p.art) : IMG[p.id] ? `<img class="pimg" src="${IMG[p.id]}" alt="${esc(ptext(p).slice(0, 80))}">` : `<div class="art gone">${ic("image-off")}<small>${t("post.imgGone")}</small></div>`) : "";
  const menu = MENU === p.id ? `<div class="menu" role="menu">
      <button role="menuitem" data-act="save" data-arg="${p.id}">${ic("bookmark")}${S.saved[p.id] ? t("post.unsave") : t("post.save")}</button>
      ${S.role === "prof" && isQ && p.course && PROFC.includes(p.course) ? `<button role="menuitem" data-act="faq" data-arg="${p.id}">${ic("book-marked")}${S.faq.includes(p.id) ? t("faq.rm") : t("faq.add")}</button>` : ""}
      ${mine ? `<button role="menuitem" data-act="delpost" data-arg="${p.id}">${ic("trash-2")}${t("post.del")}</button>` : `<button role="menuitem" data-act="hide" data-arg="${p.id}">${ic("eye-off")}${t("post.hide")}</button><button role="menuitem" class="danger" data-act="report" data-arg="${p.id}">${ic("flag")}${t("post.report")}</button>`}</div>` : "";
  return `<article class="post t-${p.type}" id="post-${p.id}">
    <header class="ph">${av(p.by)}<div class="ph-t"><div class="ph-n"><a href="#u-${p.by}">${esc(pname(p.by))}</a>${roleBadge(p.by)}</div>
      <small>${ago(hoursAgo(p))}${c ? ` · <a href="#c-${c.id}">${esc(L(c.name))}</a>` : ""}</small></div>
      <div class="ph-m"><button class="btn icon ghost sm" data-act="menu" data-arg="${p.id}" aria-label="${esc(t("post.more"))}" aria-expanded="${MENU === p.id}">${ic("more-horizontal")}</button>${menu}</div></header>
    <div class="ptags"><span class="tag t-${p.type}">${ic(typeIcon[p.type])}${t("post.type." + p.type)}</span>${p.course ? `<a class="tag code ltr" href="#course-${lc(p.course)}">${p.course}</a>` : ""}${p.type === "announcement" ? trust("prof") : ""}${p.type === "achievement" ? trust("self") : ""}${S.faq.includes(p.id) ? `<span class="tag">${ic("book-marked")}${t("faq.title")}</span>` : ""}</div>
    <p class="ptext">${esc(ptext(p))}</p>
    ${p.type === "poll" ? pollHTML(p) : ""}${p.ach ? achCard(p.ach, true, p.by === ME && S.role === "student" ? "p|" + p.id : "") : ""}${img}
    <div class="pacts">
      <button class="pa ${POP === p.id ? "pop" : ""}" data-act="helpful" data-arg="${p.id}" aria-pressed="${!!S.helpful[p.id]}">${ic("thumbs-up")}<span>${t("post.helpful")}</span>${helpfulN(p) ? `<b>${helpfulN(p)}</b>` : ""}</button>
      <button class="pa" data-act="opencm" data-arg="${p.id}" aria-expanded="${open}">${ic("message-circle")}<span>${isQ ? t("post.answer") : t("post.comment")}</span>${cmts.length ? `<b>${cmts.length}</b>` : ""}</button>
      <button class="pa" data-act="save" data-arg="${p.id}" aria-pressed="${!!S.saved[p.id]}" aria-label="${esc(S.saved[p.id] ? t("post.unsave") : t("post.save"))}">${ic("bookmark")}<span class="hide-sm">${S.saved[p.id] ? t("post.saved") : t("post.save")}</span></button>
      ${isQ && p.course && inPlan(p.course) && S.role !== "prof" ? `<button class="pa ai" data-act="askpost" data-arg="${p.id}">${ic("sparkles")}<span>${t("post.askAI")}</span></button>` : ""}
    </div>
    ${shown.length ? `<div class="cms">${shown.map((cm) => commentHTML(p, cm, acc)).join("")}</div>` : ""}
    ${!open && cmts.length > shown.length ? `<button class="link more" data-act="opencm" data-arg="${p.id}">${t("post.showAll", { n: cmts.length })}</button>` : ""}
    ${open ? `<form class="cform" data-form="comment" data-arg="${p.id}">${av(myId(), "sm")}<label class="sr" for="cf-${p.id}">${isQ ? t("post.writeAnswer") : t("post.writeComment")}</label><input class="input" id="cf-${p.id}" maxlength="600" autocomplete="off" placeholder="${esc(isQ ? t("post.writeAnswer") : t("post.writeComment"))}"><button class="btn primary sm" type="submit">${t("post.send")}</button></form>` : ""}
  </article>`;
}
function feedHTML(list, emptyMsg = t("feed.empty")) {
  return list.length ? `<div class="feed">${list.map(postHTML).join("")}</div>` : `<div class="card empty">${illo("empty")}<p>${emptyMsg}</p></div>`;
}
function composerBar(opts = {}) {
  const a = (type, icon, label) => `<button class="cb-t" data-act="compose" data-arg="${type}|${opts.comm || ""}|${opts.course || ""}">${ic(icon)}<span>${label}</span></button>`;
  return `<div class="card cbar"><div class="cb-top">${av(myId())}<button class="cb-in" data-act="compose" data-arg="${S.role === "prof" ? "announcement" : "post"}|${opts.comm || ""}|${opts.course || ""}">${t("feed.compose")}</button></div>
    <div class="cb-types">${S.role === "prof" ? a("announcement", "megaphone", t("comp.announce")) + `<button class="cb-t" data-act="newpoll">${ic("bar-chart-3")}<span>${t("post.type.poll")}</span></button>` : a("question", "circle-help", t("feed.q")) + a("achievement", "award", t("feed.ach"))}${a("photo", "image", t("feed.photo"))}</div></div>`;
}

/* ── materials (generated from chapters; demo only) ────────────────────── */
function files(code) {
  const out = [], seed = [...code].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  C[code].ch.forEach((_, i) => {
    out.push({ id: `${code}~${i}~pdf`, code, i, type: "pdf", n: 10 + ((seed + i * 7) % 14) });
    out.push({ id: `${code}~${i}~ppt`, code, i, type: "ppt", n: 16 + ((seed + i * 5) % 18) });
    out.push({ id: `${code}~${i}~sum`, code, i, type: "sum", n: 2 + ((seed + i) % 3) });
    if (i % 2 === 0) out.push({ id: `${code}~${i}~note`, code, i, type: "note", n: 3 + ((seed + i) % 4) });
  });
  return out;
}
const fileById = (id) => { const [code] = id.split("~"); return files(code).find((f) => f.id === id); };
const ftLabel = { pdf: "PDF", ppt: "PPTX", sum: "SUM", note: "NOTE" };
function fileTitle(f, lang = S.lang) {
  const kind = { pdf: "mat.lecture", ppt: "mat.slides", sum: "mat.summary", note: "mat.notes" }[f.type];
  const k = t(kind, {}, lang);
  return f.type === "pdf" || f.type === "ppt" ? `${k} ${f.i + 1}: ${chname(f.code, f.i, lang)}` : `${k}: ${chname(f.code, f.i, lang)}`;
}
const fileMeta = (f) => (f.type === "ppt" ? t("mat.slidesN", { n: f.n }) : t("mat.pages", { n: f.n })) + " · " + (f.type === "note" ? t("mat.byStudent") : t("mat.byProf"));

/* ── routing ───────────────────────────────────────────────────────────── */
function parse() {
  const h = location.hash.slice(1);
  let m = h.match(/^course-([a-z]+\d+)(?:-(about|community|materials|ai|practice|exam))?$/);
  if (m) {
    const code = m[1].toUpperCase();
    if (C[code] && inPlan(code)) return { v: "course", code, tab: m[2] || "ai" };
    return { v: "courses" };
  }
  if ((m = h.match(/^c-([a-z0-9]+)$/)) && comm(m[1])) return { v: "comm", id: m[1] };
  if ((m = h.match(/^u-([a-z0-9]+)$/)) && (m[1] === ME || m[1] === MEPROF || D.people[m[1]])) return m[1] === ME ? { v: "profile" } : { v: "user", id: m[1] };
  if ((m = h.match(/^m-([a-z0-9-]+)$/))) return { v: "messages", id: m[1] };
  if (h === "prof" && S.role === "prof") return { v: "prof" };
  if (h === "uni" && S.role === "uni") return { v: "uni" };
  if ((m = h.match(/^r-([a-z0-9]+)$/)) && roomsAll().some((r) => r.id === m[1])) return { v: "room", id: m[1] };
  if (S.role === "uni" && !["community", "search", "privacy", "prefs", "comm", "trust"].includes(h)) return { v: "uni" };
  if (["home", "plan", "courses", "search", "profile", "prefs", "community", "messages", "privacy", "more", "events", "market", "cv", "trust"].includes(h)) return { v: h };
  if (S.role === "student" && ["path", "cards", "rooms", "partners", "projects", "recap", "badges", "skills", "mentors", "offline", "timetable", "journey"].includes(h)) return { v: h };
  return { v: homeRoute() };
}
const homeRoute = () => (S.role === "prof" ? "prof" : S.role === "uni" ? "uni" : "home");
const go = (h) => { if (location.hash === "#" + h) render(); else location.hash = h; };

/* ── sign-in ───────────────────────────────────────────────────────────── */
function themeBtn(cls = "") {
  const dark = isDark();
  return `<button class="btn icon ${cls}" data-act="theme" aria-label="${esc(t("theme.toggle"))}" aria-pressed="${dark}">${ic(dark ? "sun" : "moon")}</button>`;
}
const isDark = () => S.theme === "dark" || S.theme === "oled" || (S.theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches) || (S.theme === "time" && (new Date().getHours() >= 19 || new Date().getHours() < 6));
function signin() {
  const e = AUTH.err;
  return `<div class="auth">
    ${orb()}
    <header class="auth-top">${themeBtn("soft")}<button class="btn soft sm" data-act="lang" aria-label="${esc(t("switchLangLabel"))}">${ic("languages")}<span>${t("switchLang")}</span></button></header>
    <main class="auth-card" id="main">
      <div class="auth-logo">${LOGO_()}</div>
      <p class="auth-brand">UNYDE</p>
      <h1>${t("auth.title")}</h1>
      <p class="auth-sub">${t("auth.sub")}</p>
      <form class="auth-form" data-form="signin" novalidate>
        <label class="fld ${e === "id" ? "err" : ""}" for="a-id"><span class="sr">${t("auth.id")}</span>${ic("user-round")}<input id="a-id" name="id" inputmode="numeric" autocomplete="username" placeholder="${esc(t("auth.id"))}" value="${esc(AUTH.id)}" aria-invalid="${e === "id"}" ${e === "id" ? 'aria-describedby="a-err"' : ""}></label>
        <label class="fld ${e === "pw" ? "err" : ""}" for="a-pw"><span class="sr">${t("auth.pw")}</span>${ic("lock")}<input id="a-pw" name="pw" type="${AUTH.show ? "text" : "password"}" autocomplete="current-password" placeholder="${esc(t("auth.pw"))}" aria-invalid="${e === "pw"}" ${e === "pw" ? 'aria-describedby="a-err"' : ""}>
          <button type="button" class="eye" data-act="pwshow" aria-label="${esc(AUTH.show ? t("auth.hide") : t("auth.show"))}">${ic(AUTH.show ? "eye-off" : "eye")}</button></label>
        ${e ? `<p class="ferr" id="a-err" role="alert">${ic("alert-circle")}${t(e === "id" ? "auth.errId" : "auth.errPw")}</p>` : ""}
        <div class="auth-row"><label class="check"><input type="checkbox" name="remember" ${S.remember ? "checked" : ""}><span>${t("auth.remember")}</span></label><button type="button" class="link" data-act="forgot">${t("auth.forgot")}</button></div>
        <button class="btn primary xl" type="submit" ${AUTH.loading ? "disabled" : ""}>${AUTH.loading ? `<span class="spin" aria-hidden="true"></span>${t("auth.loading")}` : `${t("auth.login")}<span class="arr">${ic(ar() ? "arrow-left" : "arrow-right")}</span>`}</button>
      </form>
      <div class="or"><span>${t("auth.or")}</span></div>
      <button class="btn xl soft wide" data-act="enter">${ic("graduation-cap")}${t("auth.demo")}</button>
      <p class="auth-note">${ic("shield-check")}<span>${t("auth.honest")}</span></p>
    </main>
    <ul class="auth-vals"><li>${ic("git-fork")}${t("auth.v1")}</li><li>${ic("sparkles")}${t("auth.v2")}</li><li>${ic("users-round")}${t("auth.v3")}</li></ul>
    <p class="auth-tag">PLAN · LEARN · CONNECT</p>
  </div>`;
}

/* ── shell ─────────────────────────────────────────────────────────────── */
function navGroups() {
  const social = S.focus ? [] : [["community", "users-round"], ["messages", "message-circle"]];
  const campus = S.focus ? [] : [["events", "calendar-days"], ["market", "shopping-bag"]];
  const me = [["privacy", "shield-check"], ["trust", "badge-check"], ["prefs", "settings"]];
  const g = (k, items) => ({ k, items });
  if (S.role === "uni") return [g("main", [["uni", "landmark"], ["community", "users-round"], ["search", "search"]]), g("me", me)];
  if (S.role === "prof") return [g("main", [["prof", "presentation"], ...social, ["search", "search"]]), g("campus", campus), g("me", [["profile", "user-round"], ...me])].filter((x) => x.items.length);
  return [g("main", [["home", "house"], ...social]), g("study", [["courses", "book-open"], ["plan", "git-fork"], ["timetable", "calendar-range"], ["path", "route"], ["cards", "layers"], ["rooms", "timer"], ["partners", "users-round"], ["projects", "kanban-square"]]), g("growth", [["journey", "map"], ["skills", "compass"], ["badges", "award"], ["mentors", "hand-helping"]]), g("campus", campus), g("me", [["profile", "user-round"], ["cv", "file-user"], ...me])].filter((x) => x.items.length);
}
const navItems = () => navGroups().flatMap((x) => x.items);
const navKey = (k) => (k === "prefs" ? "settings" : k);
const unreadMsgs = () => convos().filter((c) => c.kind !== "request" && !S.convRead[c.id] && lastMsg(c)?.by !== ME).length + convos().filter((c) => c.kind === "request").length;
function shell(r) {
  const cur = r.v === "course" ? "courses" : r.v === "comm" ? "community" : r.v === "user" ? "community" : r.v === "room" ? "rooms" : r.v;
  const unread = S.focus ? 0 : allNotifs().filter((n) => !S.read.includes(n.id)).length, um = S.focus ? 0 : unreadMsgs();
  const pop = (k) => (cur === k && LASTV !== location.hash && !VTING ? " navpop" : "");
  const link = ([k, i]) => `<a class="nav${pop(k)}" href="#${k}" ${cur === k ? 'aria-current="page"' : ""}>${ic(i)}<span>${t("nav." + navKey(k))}</span>${k === "messages" && um ? `<b class="cnt">${um}</b>` : ""}${k === "cards" && cardQueue("all").queue.length ? `<b class="cnt soft">${cardQueue("all").queue.length}</b>` : ""}</a>`;
  const side = navGroups().map((g) => `<p class="navg">${t("navg." + g.k)}</p>${g.items.map(link).join("")}`).join("");
  const moreOn = !["courses", "messages", "home", "prof", "community", "uni"].includes(cur);
  const bk = S.role === "uni" ? [["uni", "landmark"], ["community", "users-round"], ["search", "search"], ["prefs", "settings"]]
    : S.role === "prof" ? [["prof", "presentation"], ["community", "users-round"], ["create"], ["messages", "message-circle"], ["more", "layout-grid"]]
    : [["home", "house"], ["courses", "book-open"], ["create"], ["messages", "message-circle"], ["more", "layout-grid"]];
  const bottom = bk.map(([k, i]) => k === "create"
    ? `<button class="bn-create" data-act="compose" data-arg="${S.role === "prof" ? "announcement" : "post"}||" aria-label="${esc(t("nav.create"))}">${ic("plus")}</button>`
    : `<a href="#${k}" class="${pop(k).trim()}" ${cur === k || (k === "more" && moreOn) ? 'aria-current="page"' : ""}><span class="bn-i">${ic(i)}${k === "messages" && um ? `<b class="cnt">${um}</b>` : ""}</span><span>${t(k === "plan" ? "nav.planShort" : "nav." + navKey(k))}</span></a>`).join("");
  return `<div class="shell">
    <aside class="side" aria-label="UNYDE">${logo("#" + homeRoute())}
      ${S.role === "uni" ? "" : `<button class="btn primary side-create" data-act="compose" data-arg="${S.role === "prof" ? "announcement" : "post"}||">${ic("plus")}${t("nav.create")}</button>`}
      <nav class="side-nav">${side}</nav><div class="grow"></div>
      <a class="who" href="#profile">${av(myId())}<span><b>${esc(pname(myId()))}</b><small>${S.role === "prof" ? t("role.prof") : S.role === "uni" ? t("set.roles.uni") : esc(specName())}</small></span></a>
      <a class="nav" href="#home" data-act="exit">${ic("log-out")}<span>${t("nav.exit")}</span></a></aside>
    <div class="main">
      <header class="top">${logo("#" + homeRoute())}<span class="demo">${ic("flask-conical")}<span>${t("demo")}</span><span class="long">· ${t("demoBanner").split("·")[1] || ""}</span></span><div class="grow"></div>
        <button class="cmd-btn" data-act="cmd" aria-label="${esc(t("cmd.open"))}" aria-keyshortcuts="Control+K">${ic("search")}<span>${t("cmd.open")}</span><kbd>Ctrl K</kbd></button>
        <button class="btn icon ghost top-search" data-act="cmd" aria-label="${esc(t("cmd.open"))}">${ic("search")}</button>
        ${S.role === "uni" ? "" : `<button class="btn icon ghost ${S.focus ? "on" : ""}" data-act="focus" aria-label="${esc(t("focus.toggle"))}" aria-pressed="${S.focus}">${ic("focus")}</button>`}
        ${themeBtn("ghost")}
        <button class="btn sm ghost top-lang" data-act="lang" aria-label="${esc(t("switchLangLabel"))}">${ic("languages")}<span>${t("switchLang")}</span></button>
        <div class="bell ${S.focus ? "muted-bell" : ""}"><button class="btn icon ghost" data-act="notif" aria-label="${esc(t("nav.notifications"))}" aria-expanded="${NOTIF}">${ic("bell")}</button>${unread && !inQuiet() ? '<span class="dot"></span>' : ""}${inQuiet() ? `<span class="quiet" title="${esc(t("quiet.on"))}">${ic("moon")}</span>` : ""}${NOTIF ? notifPop() : ""}</div>
        <a class="top-av" href="#profile" aria-label="${esc(t("nav.profile"))}">${av(myId())}</a></header>
      ${navigator.onLine === false ? `<p class="offline" role="status">${ic("wifi-off")}${t("pwa.offline")}</p>` : ""}
      ${S.focus ? `<p class="focusbar" role="status">${ic("focus")}<span><b>${t("focus.on")}</b> · ${t("focus.onB")}</span><button class="btn sm" data-act="focus">${t("focus.off")}</button></p>` : ""}
      <main class="page ${LASTV !== location.hash && !VTING ? "enter" : ""}" id="main">${view(r)}</main>
    </div>
    <nav class="bottom" aria-label="UNYDE">${bottom}</nav>
    ${DRAWER ? drawer(DRAWER) : ""}${MODAL ? modal() : ""}
  </div>`;
}

const allNotifs = () => [...S.localNotifs.map((n) => ({ ...n, ago: hoursAgo(n) })), ...D.notifications];
function notifPop() {
  const items = allNotifs().map((n) => `<button class="it ${S.read.includes(n.id) ? "" : "unread"}" data-act="note" data-arg="${n.id}"><span class="row-ic">${ic(n.icon)}</span><span>${esc(L(n))}<small>${ago(n.ago)}</small></span></button>`).join("");
  return `<div class="pop" role="dialog" aria-label="${esc(t("notif.title"))}"><div class="pop-h"><b>${t("notif.title")}</b><button class="btn sm ghost" data-act="markall">${t("notif.markAll")}</button></div>${S.digest ? digestHTML(allNotifs()) : ""}${items}<div class="foot">${t("notif.sample")}</div></div>`;
}

function view(r) {
  if (focusBlocked(r.v)) return `<div class="card empty" style="margin-top:20px">${illo("calm")}<h3>${t("focus.on")}</h3><p>${t("focus.blocked")}</p><div class="row-btns"><a class="btn primary" href="#home">${ic("house")}${t("nav.home")}</a><button class="btn" data-act="focus">${t("focus.off")}</button></div></div>`;
  switch (r.v) {
    case "plan": return planView();
    case "courses": return coursesView();
    case "course": return courseView(r.code, r.tab);
    case "search": return searchView();
    case "profile": return profileView(ME);
    case "user": return profileView(r.id);
    case "prefs": return prefsView();
    case "privacy": return privacyView();
    case "community": return communitiesView();
    case "comm": return commView(r.id);
    case "messages": return messagesView(r.id);
    case "prof": return profView();
    case "uni": return uniView();
    case "path": return pathView();
    case "cards": return cardsView();
    case "rooms": return roomsView();
    case "room": return roomView(r.id);
    case "partners": return partnersView();
    case "market": return marketView();
    case "events": return eventsView();
    case "projects": return projectsView();
    case "cv": return cvView();
    case "more": return moreView();
    case "trust": return trustView();
    case "recap": return recapView();
    case "badges": return badgesView();
    case "skills": return skillsView();
    case "mentors": return mentorsView();
    case "offline": return offlineView();
    case "timetable": return timetableView();
    case "journey": return journeyView();
    default: return homeView();
  }
}

/* ── home: my courses, my day, feed ────────────────────────────────────── */
function storyStrip() {
  const cs = current();
  return `<section class="stories" aria-label="${esc(t("feed.myCourses"))}"><p class="muted small">${t("feed.myCourses")}</p><div class="st-row">
    ${cs.map((c, i) => `<a class="story" href="#course-${lc(c)}" data-lp="${c}" style="--d:${i * 40}ms;--ch:${courseHue(c)};--cc:${courseCol(c)}" aria-label="${esc(t("course.chatWith", { c: cname(c) }))}"><span class="st-ring"><span class="st-in"><b class="ltr">${c.replace(/\d+/, "")}</b><small class="ltr">${c.replace(/^[A-Z]+/, "")}</small></span><span class="st-ai">${ic("sparkles")}</span></span><span class="st-n">${esc(cname(c))}</span></a>`).join("")}
    <a class="story" href="#plan"><span class="st-ring plan"><span class="st-in">${ic("git-fork")}</span></span><span class="st-n">${t("nav.plan")}</span></a></div></section>`;
}
function dayCard(compact) {
  const cs = current(), now = new Date(), wd = now.getDay();
  const day = wd <= 4 ? wd : 0, weekend = wd > 4;
  const items = sched().filter((s) => (cs.includes(s.code) || s.mine) && s.days.includes(day)).sort((a, b) => a.at.localeCompare(b.at));
  const mins = now.getHours() * 60 + now.getMinutes(), toM = (x) => +x.slice(0, 2) * 60 + +x.slice(3);
  const dl = D.deadlines.filter((d) => cs.includes(d.code)).sort((a, b) => a.inDays - b.inDays).slice(0, 3);
  if (compact) return `<section class="card day compact"><div class="card-h"><h2>${t("day.title")}</h2><span class="muted small">${weekend ? t("day.next") : t("day.today")}</span></div>
    <div class="dayrow">${items.map((s) => `<a class="dchip" href="#course-${lc(s.code)}"><b class="ltr">${s.at}</b><span>${esc(cname(s.code))}</span><small>${t("day.room", { r: s.room })}</small></a>`).join("")}${dl.map((d) => `<a class="dchip due" href="#course-${lc(d.code)}"><b>${d.inDays === 1 ? t("day.tomorrow") : t("day.inDays", { n: d.inDays })}</b><span>${esc(L(d))}</span><small>${esc(cname(d.code))}</small></a>`).join("")}</div></section>`;
  return `<section class="card day"><div class="card-h"><h2>${t("day.title")}</h2><span class="badge b-plain">${t("day.sample")}</span></div>
    <p class="muted small" style="margin-bottom:10px">${weekend ? t("day.weekend") : t("day.today")}</p>
    ${items.length ? `<ol class="tl">${items.map((s) => { const live = !weekend && mins >= toM(s.at) && mins < toM(s.end); return `<li class="${live ? "live" : ""}"><span class="tl-t ltr">${s.at}</span><a href="#course-${lc(s.code)}" class="tl-c"><b>${esc(cname(s.code))}</b><small>${t("day.room", { r: s.room })} · <span class="ltr">${s.at}–${s.end}</span></small></a>${live ? `<span class="tag live">${t("day.now")}</span>` : ""}</li>`; }).join("")}</ol>` : `<p class="muted">${t("day.none")}</p>`}
    ${dl.length ? `<h3 class="sub-h">${t("day.deadlines")}</h3><div class="dl-list">${dl.map((d) => `<a href="#course-${lc(d.code)}" class="dl-it"><span class="dl-d"><b>${d.inDays}</b><small>${t("ago.d", { n: "" }).trim()}</small></span><span><b>${esc(L(d))}</b><small>${esc(cname(d.code))} · <b class="startby">${startBy(d)}</b></small></span></a>`).join("")}</div>` : ""}
  </section>`;
}
function progressCard() {
  const s = stats();
  return `<a class="card prog" href="#plan"><div class="ring sm">${ring(s.pct, 96, 10)}<div class="lbl"><b>${s.pct}%</b></div></div><div><small>${t("home.progress")}</small><b>${t("home.progressOf", { done: s.doneCr, total: s.total })}</b><span class="mini"><i class="sw ok"></i>${s.n.done} <i class="sw open"></i>${s.n.open} <i class="sw lock"></i>${s.n.locked}</span></div></a>`;
}
function suggestComms() {
  const list = D.communities.filter((c) => !S.joined.includes(c.id) && (c.kind !== "major" || c.id === S.spec)).slice(0, 3);
  if (!list.length) return "";
  return `<section class="card"><div class="card-h"><h2>${t("comm.discover")}</h2><a class="btn sm ghost" href="#community">${t("nav.community")}</a></div><div class="list">${list.map(commRow).join("")}</div></section>`;
}
function homeView() {
  const mineIds = new Set(spec().courses);
  const f = { all: () => true, question: (p) => p.type === "question", achievement: (p) => p.type === "achievement", photo: (p) => p.type === "photo", poll: (p) => p.type === "poll", mycourses: (p) => p.course && mineIds.has(p.course), saved: (p) => S.saved[p.id] };
  const list = allPosts().filter(visible).filter(f[FEEDF]);
  const chips = [["all", "feed.all"], ["question", "feed.questions"], ["achievement", "feed.achievements"], ["photo", "feed.photos"], ["poll", "post.type.poll"], ["mycourses", "feed.mycourses"], ["saved", "feed.saved"]]
    .map(([k, l]) => `<button class="chip" data-act="feedf" data-arg="${k}" aria-pressed="${FEEDF === k}">${t(l)}</button>`).join("");
  const sk = streak(), due = cardQueue("all").queue.length;
  const tools = `<div class="home-chips"><button class="hchip" data-act="pomostart" data-arg="25">${ic("timer-reset")}<span>${t("pomo.chip")}</span></button><a class="hchip streak" href="#cards" title="${esc(t("home.streakB"))}">${ic("flame")}<span>${sk ? t("home.streak", { n: sk }) : t("home.streak0")}</span></a>${due ? `<a class="hchip" href="#cards">${ic("layers")}<span>${t("home.due", { n: due })}</span></a>` : ""}<a class="hchip" href="#path">${ic("route")}<span>${t("nav.path")}</span></a><a class="hchip" href="#rooms">${ic("timer")}<span>${t("nav.rooms")}</span></a></div>`;
  const W = { lecture: () => (S.focus ? "" : lectureWidget()), word: () => (S.focus ? "" : wordCard()), continue: continueCard, today: () => (S.focus ? "" : todayCard()), stories: storyStrip, tools: () => tools, progress: progressCard, week: weekCard, day: () => `<div class="home-aside-d">${dayCard()}</div>`, comms: () => (S.focus ? "" : suggestComms()) };
  const topW = S.home.order.filter((k) => ["continue", "today", "stories", "tools", "lecture"].includes(k) && shown(k)).map((k) => hw(k, W[k]())).join("");
  const asideW = S.home.order.filter((k) => !["continue", "today", "stories", "tools", "lecture"].includes(k) && shown(k)).map((k) => hw(k, W[k]())).join("");
  if (S.focus) return `<div class="home"><div class="home-main">
      ${helloBand(t("focus.onB"))}
      ${examSoon()}${topW}${shown("day") || shown("week") ? `<div class="home-aside-m">${shown("day") ? dayCard(true) : ""}${shown("week") ? weekCard() : ""}</div>` : ""}
      <h2 class="mb" style="margin-top:8px">${t("home.tools")}</h2><div class="tools">${toolTiles(["cards", "path", "rooms", "projects"])}</div></div>
    <aside class="home-aside">${asideW}</aside></div>`;
  return `<div class="home">
    <div class="home-main">
      ${helloBand(`${esc(L(D.university))} · ${esc(specName())} · ${levelName()}`)}
      ${examSoon()}${topW}
      ${shown("day") || shown("week") ? `<div class="home-aside-m">${shown("day") ? dayCard(true) : ""}${shown("week") ? weekCard() : ""}</div>` : ""}
      ${composerBar()}
      <div class="filters scroll" role="group">${chips}</div>
      <p class="note">${ic("info")}<span>${t("feed.order")} ${t("feed.demoNote")}</span></p>
      ${SKEL ? skeleton() : feedHTML(list, FEEDF === "saved" ? t("feed.emptySaved") : t("feed.empty"))}
    </div>
    <aside class="home-aside">${asideW}</aside>
  </div>`;
}

/* ── communities ───────────────────────────────────────────────────────── */
function commRow(c) {
  const mem = isMember(c.id);
  return `<div class="crow"><a class="crow-l" href="#c-${c.id}"><span class="cic k-${c.kind}">${ic(c.icon)}</span><span class="tx"><b>${esc(L(c.name))}</b><small>${t("comm.kind." + c.kind)} · ${t("comm.members", { n: c.members })}</small></span></a>
    ${c.kind === "course" ? "" : `<button class="btn sm ${mem ? "" : "primary"}" data-act="join" data-arg="${c.id}" aria-pressed="${mem}">${mem ? ic("check") + t("comm.joined") : t("comm.join")}</button>`}</div>`;
}
function communitiesView() {
  const mine = D.communities.filter((c) => S.joined.includes(c.id));
  const other = D.communities.filter((c) => !S.joined.includes(c.id) && (c.kind !== "major" || c.id === S.spec));
  const courses = (S.role === "prof" ? PROFC.map(lc) : myCourseComms()).map(comm);
  return `<div class="page-h"><div><h1>${t("comm.title")}</h1><p>${t("comm.sub")}</p></div></div>
    <p class="note" style="margin-bottom:16px">${ic("info")}<span>${t("feed.demoNote")}</span></p>
    <div class="grid g-2">
      <section class="card"><h2 class="mb">${t("comm.mine")}</h2><div class="list">${mine.length ? mine.map(commRow).join("") : `<p class="muted">${t("feed.empty")}</p>`}</div></section>
      <section class="card"><h2 class="mb">${t("comm.discover")}</h2><div class="list">${other.length ? other.map(commRow).join("") : `<p class="muted">${t("feed.empty")}</p>`}</div></section>
    </div>
    <section style="margin-top:16px"><h2 class="mb">${t("comm.courses")}</h2><div class="cgrid">${courses.map((c) => `<a class="ccard" href="#c-${c.id}"><span style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="cic k-course">${ic("book-open")}</span><span class="muted small ltr">${c.code}</span></span><span class="t">${esc(L(c.name))}</span><span class="m">${t("comm.members", { n: c.members })}</span></a>`).join("")}</div></section>`;
}
function commView(id) {
  const c = comm(id), mem = isMember(id);
  const list = allPosts().filter((p) => p.comm === id);
  const qs = list.filter((p) => p.type === "question").length;
  const group = D.convos.find((x) => x.course && lc(x.course) === id);
  const isCourse = c.kind === "course", courseOk = isCourse && inPlan(c.code) && S.role !== "prof";
  return `<a class="crumb" href="#community">${ic(ar() ? "arrow-right" : "arrow-left")}${t("comm.title")}</a>
    <section class="card chero"><span class="cic xl k-${c.kind}">${ic(c.icon)}</span><div class="grow"><div class="m"><span class="badge b-plain">${t("comm.kind." + c.kind)}</span>${isCourse ? `<span class="badge b-plain ltr">${c.code}</span>` : ""}</div><h1>${esc(L(c.name))}</h1><p class="muted">${esc(L(c.desc))}</p>
      <p class="muted small" style="margin-top:6px">${t("comm.members", { n: c.members + (mem && !isCourse ? 1 : 0) })} · ${qs} ${t("feed.questions")}</p></div>
      <div class="chero-a">${isCourse ? `<span class="muted small">${ic("check")} ${t("comm.courseAuto")}</span>` : `<button class="btn ${mem ? "" : "primary"}" data-act="join" data-arg="${id}" aria-pressed="${mem}">${mem ? ic("check") + t("comm.joined") : t("comm.join")}</button>`}
        ${courseOk ? `<a class="btn primary" href="#course-${id}">${ic("sparkles")}${t("comm.tutor")}</a><a class="btn" href="#course-${id}-materials">${ic("folder-open")}${t("comm.materials")}</a>` : ""}
        ${group ? `<a class="btn" href="#m-${group.id}">${ic("messages-square")}${t("comm.group")}</a>` : ""}</div></section>
    <div class="cgrid2">
      <div>${mem ? composerBar({ comm: id, course: isCourse ? c.code : "" }) : ""}${feedHTML(list)}</div>
      <aside>${isCourse ? faqBlock(c.code) : ""}<section class="card"><h3 class="mb">${t("comm.rulesT")}</h3><ol class="rules"><li>${t("comm.r1")}</li><li>${t("comm.r2")}</li><li>${t("comm.r3")}</li></ol></section></aside>
    </div>`;
}

/* ── messages ──────────────────────────────────────────────────────────── */
function convos() {
  const base = [...D.convos, ...S.newConvs].filter((c) => S.reqs[c.id] !== "declined").map((c) => (c.kind === "request" && S.reqs[c.id] === "accepted" ? { ...c, kind: "dm" } : c));
  return base.sort((a, b) => hoursAgo(lastMsg(a) || { ago: 999 }) - hoursAgo(lastMsg(b) || { ago: 999 }));
}
const convMsgs = (c) => [...(c.msgs || []), ...(S.dms[c.id] || [])];
const lastMsg = (c) => convMsgs(c).at(-1);
function convTitle(c) {
  if (c.with) return pname(c.with);
  if (c.course) return `${t("msg.course")} · ${c.course}`;
  return L(c.name);
}
function convAv(c) { return c.with ? av(c.with) : `<span class="av grp" aria-hidden="true">${ic(c.course ? "book-open" : "users-round")}</span>`; }
function messagesView(id) {
  const list = convos(), q = norm(MSGQ);
  const shown = list.filter((c) => !q || norm(convTitle(c) + " " + convMsgs(c).map((m) => m.text ?? L(m)).join(" ")).includes(q));
  const reqs = shown.filter((c) => c.kind === "request"), rest = shown.filter((c) => c.kind !== "request");
  const cur = list.find((c) => c.id === id);
  const item = (c) => { const m = lastMsg(c), unread = c.kind === "request" || (!S.convRead[c.id] && m && m.by !== ME); return `<a class="cv ${cur && cur.id === c.id ? "on" : ""}" href="#m-${c.id}" ${cur && cur.id === c.id ? 'aria-current="page"' : ""}>${convAv(c)}<span class="tx"><b>${esc(convTitle(c))}</b><small>${m ? esc((m.by === ME ? t("post.you") + ": " : "") + (m.text ?? L(m))) : ""}</small></span><span class="cv-m"><small>${m ? ago(hoursAgo(m)) : ""}</small>${unread ? '<i class="udot"></i>' : ""}</span></a>`; };
  const listHTML = `<div class="cvlist"><div class="searchbox sm">${ic("search")}<label class="sr" for="mq">${t("msg.search")}</label><input class="input" id="mq" type="search" placeholder="${esc(t("msg.search"))}" value="${esc(MSGQ)}"></div>
    ${reqs.length ? `<p class="cv-h">${t("msg.requests")}</p>${reqs.map(item).join("")}` : ""}<p class="cv-h">${t("msg.title")}</p>${rest.length ? rest.map(item).join("") : `<p class="muted small" style="padding:10px">${t("msg.none")}</p>`}</div>`;
  return `<div class="page-h msg-h ${cur ? "has-cur" : ""}"><div><h1>${t("msg.title")}</h1></div></div>
    <div class="msgs-wrap ${cur ? "has-cur" : ""}">${listHTML}${cur ? threadHTML(cur) : `<section class="thread empty-t"><div class="empty"><div class="ic">${ic("message-circle")}</div><p>${t("msg.empty")}</p></div></section>`}</div>`;
}
function threadHTML(c) {
  const ms = convMsgs(c), p = c.with ? person(c.with) : null;
  const sub = c.with ? `${roleBadge(c.with)}<small>${esc(L(p.title))}</small>` : `<small>${t("msg.group", { n: c.members })}${c.course ? " · " + esc(cname(c.course)) : ""}</small>`;
  let lastMine = -1; ms.forEach((m, i) => { if (m.by === ME && m.ts) lastMine = i; });
  const bubbles = ms.map((m, i) => `<div class="bm ${m.by === ME ? "me" : ""}">${m.by !== ME && !c.with ? av(m.by, "sm") : ""}<div><div class="bub">${!c.with && m.by !== ME ? `<b class="bn">${esc(pname(m.by))}</b>` : ""}${esc(m.text ?? L(m))}</div>${rx(c.id + "~" + i)}<small>${ago(hoursAgo(m))}${i === lastMine ? " · " + t("msg.local") : ""}</small></div></div>`).join("");
  const req = c.kind === "request";
  return `<section class="thread" aria-label="${esc(convTitle(c))}">
    <header class="th-h"><a class="btn icon ghost th-back" href="#messages" aria-label="${esc(t("msg.back"))}">${ic(ar() ? "arrow-right" : "arrow-left")}</a>${convAv(c)}<div class="grow"><b>${c.with ? `<a href="#u-${c.with}">${esc(convTitle(c))}</a>` : esc(convTitle(c))}</b><div class="th-sub">${sub}</div></div>
      ${c.course && inPlan(c.course) ? `<a class="btn sm" href="#course-${lc(c.course)}">${ic("sparkles")}<span class="hide-sm">${t("comm.tutor")}</span></a>` : ""}</header>
    ${p && p.role === "prof" ? `<div class="th-note">${ic("clock")}<span>${esc(L(p.office))} · ${t("msg.officeHint")}</span></div>` : ""}
    <div class="th-b" id="thread">${bubbles}</div>
    ${req ? `<div class="th-req"><p>${ic("shield")} ${t("msg.reqB", { name: esc(pname(c.with)) })}</p><div class="row-btns"><button class="btn primary" data-act="reqok" data-arg="${c.id}">${t("msg.accept")}</button><button class="btn" data-act="reqno" data-arg="${c.id}">${t("msg.decline")}</button></div></div>`
      : `<form class="composer" data-form="dm" data-arg="${c.id}"><label class="sr" for="dm-in">${t("msg.ph")}</label><textarea id="dm-in" rows="1" maxlength="1000" placeholder="${esc(t("msg.ph"))}">${esc(DMDRAFT[c.id] || "")}</textarea><button class="btn primary icon" type="submit" aria-label="${esc(t("msg.send"))}">${ic("send-horizontal")}</button></form>`}
  </section>`;
}
function canMessage(id) {
  const p = person(id);
  if (p.messages === "none") return false;
  if (p.messages === "courses" || p.messages === "university") return p.uni === "home";
  return true;
}
function startConv(id) {
  let c = [...D.convos, ...S.newConvs].find((x) => x.with === id);
  if (!c) { c = { id: "d-" + id, kind: "dm", with: id, msgs: [] }; S.newConvs.push(c); save(); }
  if (S.reqs[c.id] === "declined") delete S.reqs[c.id];
  go("m-" + c.id);
}

/* ── profile (LinkedIn-style) ──────────────────────────────────────────── */
function profileView(id) {
  const self = id === ME || id === MEPROF;
  const p = person(self ? myId() : id), pv = S.privacy, asOther = self && VIEWAS;
  const name = pname(p.id), s = stats(), ds = doneSet();
  const hiddenAll = asOther && pv.profile === "me";
  const posts = allPosts().filter((x) => x.by === p.id);
  const ach = p.ach || [];
  const done = spec().courses.filter((c) => ds.has(c));
  const meta = p.role === "prof" ? `${esc(L(D.faculty))} · ${esc(L(D.university))}` : `${esc(p.uni === "b" ? L(D.otherUni) : L(D.university))} · ${p.spec ? esc(D.specs[p.spec][S.lang]) : ""} · ${t("yearOrdinal")[(p.year || 1) - 1]}`;
  const actions = self
    ? `${S.role === "student" ? `<button class="btn" data-act="viewas" aria-pressed="${VIEWAS}">${ic(VIEWAS ? "eye-off" : "eye")}${VIEWAS ? t("me.viewAsOff") : t("me.viewAs")}</button>` : ""}${!VIEWAS && S.role === "student" ? `<button class="btn primary" data-act="editon">${ic("pencil")}${t("me.edit")}</button>` : ""}`
    : canMessage(id) ? `<button class="btn primary" data-act="dm" data-arg="${id}">${ic("message-circle")}${t("msg.start")}</button>` : `<span class="muted small blocked">${ic("lock")}${t("msg.blocked")}</span>`;
  const head = `<section class="card prof-card"><div class="cover ${self && S.role === "student" ? "cv-" + S.cover : ""}" style="--h:${p.hue}"></div><div class="prof-in">${av(p.id, "xl")}
      <div class="prof-t"><div class="m"><h1>${esc(name)}</h1>${roleBadge(p.id)}${self ? `<span class="badge b-demo">${ic("flask-conical")}${t("demo")}</span>` : ""}</div>
        <p class="headline">${esc(L(p.title))}</p><p class="muted small">${meta}</p></div>
      <div class="prof-a">${actions}</div></div>
      ${asOther ? `<div class="callout info" style="margin:0 20px 18px">${ic("eye")}<span>${t("me.viewAsNote")}</span></div>` : ""}</section>`;
  if (hiddenAll) return head + `<section class="card empty"><div class="ic">${ic("lock")}</div><p>${t("me.hiddenByPrivacy")}</p></section>`;
  const form = EDIT && self ? `<form class="card" data-form="profile"><h2 class="mb">${t("me.edit")}</h2><div class="form">
      <label for="pf-name">${t("profile.name")}<input class="input" id="pf-name" name="name" maxlength="40" required value="${esc(S.name)}"></label>
      <label for="pf-head">${t("me.headline")}<input class="input" id="pf-head" name="headline" maxlength="80" placeholder="${esc(t("me.headlinePh"))}" value="${esc(S.headline)}"></label>
      <label for="pf-spec">${t("profile.spec")}<select class="input" id="pf-spec" name="spec">${Object.keys(D.specs).map((k) => `<option value="${k}" ${k === S.spec ? "selected" : ""}>${esc(specName(k))}</option>`).join("")}</select></label>
      <label for="pf-year">${t("profile.level")}<select class="input" id="pf-year" name="year">${[1, 2, 3, 4].map((y) => `<option value="${y}" ${y === S.year ? "selected" : ""}>${t("yearOrdinal")[y - 1]}</option>`).join("")}</select></label>
      <fieldset class="full covers"><legend>${t("me.cover")}</legend>${[0, 1, 2, 3, 4, 5].map((n) => `<label class="cvp cv-${n}" for="cvr-${n}"><input type="radio" id="cvr-${n}" name="cover" value="${n}" ${S.cover === n ? "checked" : ""}><span class="sr">${t("me.cover")} ${n + 1}</span></label>`).join("")}</fieldset>
      ${framesField()}
      <label for="pf-bio" class="full">${t("me.bio")}<textarea class="input" id="pf-bio" name="bio" rows="3" maxlength="280">${esc(S.bio)}</textarea></label>
    </div><p class="note" style="margin:12px 0">${ic("info")}${t("profile.specChange")}</p>
    <div class="row-btns"><button class="btn primary" type="submit">${t("profile.save")}</button><button class="btn" type="button" data-act="editoff">${t("profile.cancel")}</button></div></form>` : "";
  const about = `<section class="card"><h2 class="mb">${t("me.about")}</h2>${L(p.bio) ? `<p>${esc(L(p.bio))}</p>` : `<p class="muted">${self ? t("me.aboutEmpty") : "—"}</p>`}
    ${p.role === "prof" && p.office ? `<p class="note" style="margin-top:10px">${ic("clock")}${esc(L(p.office))}</p>` : ""}
    ${p.teaches ? `<h3 class="sub-h">${t("me.teaches")}</h3><div class="chips">${p.teaches.map((c) => `<a class="tag code" href="#c-${lc(c)}"><span class="ltr">${c}</span> ${esc(cname(c))}</a>`).join("")}</div>` : ""}</section>`;
  const achS = p.role === "prof" ? "" : `<section class="card"><div class="card-h"><h2>${t("me.ach")}</h2>${self && !VIEWAS ? `<button class="btn sm" data-act="compose" data-arg="achievement||">${ic("plus")}${t("me.achAdd")}</button>` : ""}</div>
    ${ach.length ? `<div class="list">${ach.map((a, i) => achCard(a, false, self && !VIEWAS && S.role === "student" ? "a|" + i : "")).join("")}</div><p class="note" style="margin-top:10px">${ic("info")}${t("post.selfReported")}</p>` : `<p class="muted">${t("me.achEmpty")}</p>`}</section>`;
  const showCourses = self ? !asOther || pv.courses : false;
  const skills = self && S.role === "student" ? `<section class="card"><div class="card-h"><h2>${t("me.skills")}</h2>${!asOther ? `<span class="muted small">${pv.courses ? ic("eye") : ic("eye-off")}</span>` : ""}</div>
    ${showCourses ? `<div class="chips">${done.map((c) => `<span class="tag">${esc(cname(c))}</span>`).join("")}</div><p class="note" style="margin-top:10px">${ic("info")}${t("me.skillsNote")}</p>` : `<p class="muted">${ic("lock")} ${t("me.hiddenByPrivacy")}</p>`}</section>` : "";
  const prog = self && S.role === "student" && (!asOther || pv.progress) ? `<a class="card prog" href="#plan"><div class="ring sm">${ring(s.pct, 96, 10, "var(--cyan)", "var(--surface2)")}<div class="lbl"><b>${s.pct}%</b></div></div><div><small>${t("home.progress")}</small><b>${t("home.progressOf", { done: s.doneCr, total: s.total })}</b>${!asOther ? `<span class="muted small">${pv.progress ? "" : ic("lock") + " " + t("me.privateProgress")}</span>` : ""}</div></a>` : "";
  return `${head}${form}<div class="prof-grid ${prog || skills ? "" : "one"}"><div class="prof-col">${about}${achS}<section><h2 class="mb">${t("me.posts")}</h2>${feedHTML(posts, t("me.postsEmpty"))}</section></div>${prog || skills ? `<aside class="prof-col">${prog}${skills}</aside>` : ""}</div>`;
}

/* ── professor view ────────────────────────────────────────────────────── */
function unansweredQs() {
  return allPosts().filter((p) => p.type === "question" && PROFC.includes(p.course) && !acceptedOf(p) && !commentsOf(p).some((c) => person(c.by).role === "prof"));
}
function profView() {
  const un = unansweredQs();
  const answered = allPosts().filter((p) => PROFC.includes(p.course) && commentsOf(p).some((c) => person(c.by).role === "prof")).length;
  const anns = allPosts().filter((p) => p.type === "announcement" && PROFC.includes(p.course)).length;
  const topic = (code) => {
    const base = D.topicCounts[code] || C[code].ch.map(() => 0);
    const local = C[code].ch.map((_, i) => (S.chats[code] || []).filter((th) => th.ch === i).length);
    const n = base.map((v, i) => v + local[i]), max = Math.max(...n, 5);
    return `<div class="topic"><h3><span class="ltr">${code}</span> · ${esc(cname(code))}</h3>${C[code].ch.map((_, i) => `<div class="tb"><span>${i + 1}. ${esc(chname(code, i))}</span>${n[i] >= 5 ? `<div class="bar"><i style="width:${(n[i] / max) * 100}%"></i></div><small>${t("prof.ask", { n: n[i] })}</small>` : `<div class="bar"></div><small class="muted">${t("prof.few")}</small>`}</div>`).join("")}</div>`;
  };
  return `<div class="page-h"><div><h1>${t("prof.title")}</h1><p>${t("prof.demo", { c: PROFC.join(" · ") })}</p></div><div class="row-btns"><button class="btn" data-act="newpoll">${ic("bar-chart-3")}${t("poll.new")}</button><button class="btn primary" data-act="compose" data-arg="announcement|hm301|HM301">${ic("megaphone")}${t("prof.announce")}</button></div></div>
    <div class="callout info" style="margin-bottom:16px">${ic("shield-check")}<span>${t("prof.privacy")}</span></div>
    <div class="grid g-stats3">${[["q", un.length, "circle-help"], ["a", answered, "message-circle-reply"], ["ann", anns, "megaphone"]].map(([k, v, i]) => `<div class="card stat"><span class="stat-ic">${ic(i)}</span><b>${v}</b><span class="lab">${t("prof.stats." + k)}</span></div>`).join("")}</div>
    <div class="grid g-dash" style="margin-top:16px">
      <section><div class="card-h"><h2>${t("prof.unanswered")}</h2><span class="badge b-open">${t("prof.unansweredN", { n: un.length })}</span></div>
        ${un.length ? `<div class="feed">${un.map((p) => { OPEN.add(p.id); return postHTML(p); }).join("")}</div>` : `<div class="card empty">${illo("done")}<p>${t("prof.allAnswered")}</p></div>`}</section>
      <section class="card"><h2>${t("prof.topics")}</h2><p class="muted small" style="margin:4px 0 14px">${t("prof.topicsNote")}</p>${PROFC.map(topic).join("")}</section>
    </div>`;
}

/* ── academic plan ─────────────────────────────────────────────────────── */
const NW = 200, NH = 66, CW = 262, RH = 84, PX = 24, PY = 46;
const catOrder = { university: 0, faculty: 1, major: 2 };
function layout() {
  const cols = {};
  for (const c of spec().courses) (cols[C[c].level] ??= []).push(c);
  const levels = Object.keys(cols).map(Number).sort((a, b) => a - b), nc = levels.length;
  const maxRows = Math.max(...levels.map((l) => cols[l].length));
  const row = {}, pos = {};
  levels.forEach((lv, i) => {
    const list = cols[lv];
    if (i === 0) list.sort((a, b) => catOrder[C[a].cat] - catOrder[C[b].cat] || a.localeCompare(b));
    else {
      const bary = (c) => { const ps = (C[c].pre || []).flat().filter((p) => p in row); return ps.length ? ps.reduce((s, p) => s + row[p], 0) / ps.length : 99; };
      list.sort((a, b) => bary(a) - bary(b) || a.localeCompare(b));
    }
    const off = ((maxRows - list.length) * RH) / 2;
    list.forEach((c, j) => {
      row[c] = j + off / RH;
      const col = ar() ? nc - 1 - i : i;
      pos[c] = { x: PX + col * CW, y: PY + off + j * RH };
    });
  });
  const heads = levels.map((lv, i) => ({ lv, x: PX + (ar() ? nc - 1 - i : i) * CW }));
  return { pos, heads, W: PX * 2 + (nc - 1) * CW + NW, H: PY + maxRows * RH + 8 };
}

function planView() {
  const ds = doneSet(), s = stats();
  const filters = ["all", "done", "open", "locked"].map((f) => `<button class="chip" data-act="filter" data-arg="${f}" aria-pressed="${FILTER === f}">${f === "all" ? t("plan.filterAll") : t("status." + f)}${f === "all" ? "" : ` <span class="muted">${s.n[f]}</span>`}</button>`).join("");
  const seg = `<div class="seg" role="group"><button data-act="pview" data-arg="map" aria-pressed="${PLANVIEW === "map"}">${ic("git-fork")}${t("plan.map")}</button><button data-act="pview" data-arg="list" aria-pressed="${PLANVIEW === "list"}">${ic("list")}${t("plan.list")}</button></div>`;
  const legend = `<div class="legend" aria-label="${esc(t("plan.legend"))}"><span><i class="l-done"></i>${t("plan.legendDone")}</span><span><i class="l-open"></i>${t("plan.legendOpen")}</span><span><i class="l-locked"></i>${t("plan.legendLocked")}</span>
    <span><svg viewBox="0 0 28 10"><path d="M0 5H28" stroke="currentColor" stroke-width="2"/></svg>${t("plan.legendSolid")}</span><span><svg viewBox="0 0 28 10"><path d="M0 5H28" stroke="currentColor" stroke-width="2" stroke-dasharray="4 4"/></svg>${t("plan.legendDashed")}</span></div>`;
  return `<div class="page-h"><div><h1>${t("plan.title")}</h1><p>${t("plan.sub", { spec: esc(specName()), n: spec().courses.length })} · ${t("home.progressOf", { done: s.doneCr, total: s.total })}</p></div>${seg}</div>
    <div class="plan-tools"><div class="filters" role="group">${filters}</div></div>
    ${PLANVIEW === "map" ? mapView(ds) : listView(ds)}
    ${legend}
    <p class="note" style="margin-top:12px">${ic("info")}${t("plan.sample")}</p>`;
}

function related(code) {
  if (!code) return null;
  return new Set([code, ...(C[code].pre || []).flat(), ...dependents(code)]);
}
function mapView(ds) {
  const { pos, heads, W, H } = layout(), rel = related(DRAWER);
  let edges = "";
  for (const c of spec().courses) {
    for (const g of C[c].pre || []) for (const p of g) {
      if (!pos[p]) continue;
      const a = pos[p], b = pos[c];
      const sx = ar() ? a.x : a.x + NW, tx = ar() ? b.x + NW : b.x, sy = a.y + NH / 2, ty = b.y + NH / 2, m = (sx + tx) / 2;
      const hl = DRAWER && (c === DRAWER || p === DRAWER);
      const cls = ["edge", ds.has(p) ? "e-done" : "", g.length > 1 ? "dash" : "", hl ? "hl" : DRAWER ? "dim" : ""].join(" ");
      edges += `<path class="${cls}" d="M${sx} ${sy}C${m} ${sy} ${m} ${ty} ${tx} ${ty}"/>`;
    }
  }
  const nodes = spec().courses.map((c) => {
    const x = st(c, ds), p = pos[c];
    const dim = (FILTER !== "all" && FILTER !== x) || (rel && !rel.has(c));
    return `<button class="node s-${x} ${DRAWER === c ? "sel" : ""} ${dim ? "dim" : ""}" style="left:${p.x}px;top:${p.y}px" data-act="node" data-arg="${c}" aria-label="${esc(cname(c))}, ${c}, ${t("status." + x)}">
      <span class="cd">${ic(stIcon[x])}<span class="ltr">${c}</span><span>· ${t("credits", { n: C[c].cr })}</span>${isElective(c) ? `<span>· ${t("req.elective")}</span>` : ""}</span><span class="nm">${esc(cname(c))}</span></button>`;
  }).join("");
  const lvPct = (lv) => { const cs = spec().courses.filter((c) => C[c].level === lv); return Math.round((cs.filter((c) => ds.has(c)).length / cs.length) * 100); };
  const hd = heads.map((h) => `<div class="colh" style="left:${h.x}px;top:14px">${t("yearOrdinal")[h.lv - 1]}<span class="colp" style="--p:${lvPct(h.lv)}%"><i></i></span><small>${lvPct(h.lv)}%</small></div>`).join("");
  return `<div class="viewport" id="vp" data-w="${W}" data-h="${H}">
      <div class="canvas" id="cv" style="width:${W}px;height:${H}px"><svg class="edges" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${edges}</svg>${hd}${nodes}</div>
      <div class="zoom"><button class="btn" data-act="zoom" data-arg="in" aria-label="${esc(t("plan.zoomIn"))}">${ic("plus")}</button><button class="btn" data-act="zoom" data-arg="out" aria-label="${esc(t("plan.zoomOut"))}">${ic("minus")}</button><button class="btn" data-act="zoom" data-arg="fit" aria-label="${esc(t("plan.fit"))}">${ic("maximize-2")}</button></div>
      <div class="hint">${t("plan.hint")}</div></div>`;
}
function listView(ds) {
  const levels = [...new Set(spec().courses.map((c) => C[c].level))].sort();
  return `<div class="years">${levels.map((lv) => {
    const cs = spec().courses.filter((c) => C[c].level === lv && (FILTER === "all" || st(c, ds) === FILTER));
    if (!cs.length) return "";
    return `<section><h3>${t("yearOrdinal")[lv - 1]}</h3><div class="cgrid">${cs.map((c) => ccard(c, ds, "node")).join("")}</div></section>`;
  }).join("")}</div>`;
}
function ccard(c, ds, act) {
  const x = st(c, ds), pct = x === "done" ? 100 : Math.round(((S.exam[c]?.chs.length || 0) / C[c].ch.length) * 100);
  const inner = `<span style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span class="cc-h"><span class="cc-ic">${ic(courseIcon(c))}</span><span class="muted small ltr" style="font-weight:600">${c}</span></span><span class="cc-r">${x !== "locked" && !act ? `<span class="mring" title="${esc(t("fx.covered", { n: pct }))}">${ring(pct, 30, 4, x === "done" ? "var(--ok)" : "var(--primary)", "var(--surface3)")}<span class="sr">${t("fx.covered", { n: pct })}</span></span>` : ""}${badge(x)}</span></span><span class="t">${esc(cname(c))}</span><span class="m"><span>${t("credits", { n: C[c].cr })}</span><span>·</span><span>${t("catShort." + C[c].cat)}</span>${isElective(c) ? `<span>·</span><span>${t("req.elective")}</span>` : ""}</span>`;
  if (act) return `<button class="ccard s-${x}" style="--ch:${courseHue(c)};--cc:${courseCol(c)}" data-act="${act}" data-arg="${c}">${inner}</button>`;
  return `<div class="ccard s-${x} has-chat" style="--ch:${courseHue(c)};--cc:${courseCol(c)}" data-lp="${c}"><a class="ccard-l" href="#course-${lc(c)}-about">${inner}</a><a class="chat-cta" href="#course-${lc(c)}" aria-label="${esc(t("course.chatWith", { c: cname(c) }))}">${ic("sparkles")}<span>${t("course.ai")}</span></a></div>`;
}

/* course detail pieces, shared by the drawer and the course page */
function prereqBlock(c, ds) {
  const pre = C[c].pre || [];
  const pill = (p) => { const x = st(p, ds); return `<button class="pill" data-act="node" data-arg="${p}"><span class="ic-${x}" style="border-radius:7px;padding:4px;display:grid">${ic(stIcon[x])}</span><span class="grow">${esc(cname(p))} <span class="muted small ltr">${p}</span></span>${ic(ar() ? "chevron-left" : "chevron-right")}</button>`; };
  const body = pre.length ? pre.map((g) => (g.length > 1 ? `<div class="grp"><small>${t("course.anyOf")}</small>${g.map(pill).join("")}</div>` : pill(g[0]))).join("") : `<p class="muted small">${t("course.noPrereqs")}</p>`;
  const co = (C[c].co || []).length ? `<div class="sect"><h3>${t("course.coreqs")}</h3><div class="prq">${C[c].co.map(pill).join("")}</div></div>` : "";
  const deps = dependents(c);
  const un = `<div class="sect"><h3>${t("course.unlocks")}</h3>${deps.length ? `<div class="prq">${deps.map(pill).join("")}</div>` : `<p class="muted small">${t("course.unlocksNone")}</p>`}</div>`;
  return `<div class="sect"><h3>${t("course.prereqs")}</h3><div class="prq">${body}</div></div>${co}${un}`;
}
function toggleBlock(c, ds) {
  const x = st(c, ds);
  const missing = (C[c].pre || []).filter((g) => !g.some((p) => ds.has(p)));
  const lockMsg = x === "locked" ? `<div class="callout">${ic("lock")}<span>${t("course.lockedWhy")} ${missing.map((g) => g.map((p) => esc(cname(p))).join(" / ")).join(ar() ? "، " : ", ")}</span></div>` : "";
  return `${lockMsg}<div style="display:flex;flex-direction:column;gap:6px"><button class="btn ${x === "done" ? "" : "primary"}" data-act="toggle" data-arg="${c}" ${x === "locked" ? "disabled" : ""}>${ic(x === "done" ? "rotate-ccw" : "check")}${x === "done" ? t("course.markUndone") : t("course.markDone")}</button><span class="muted small">${t("course.markNote")}</span></div>`;
}
const chaptersList = (c) => `<ol class="chlist">${C[c].ch.map((_, i) => `<li><span class="n">${i + 1}</span>${esc(chname(c, i))}</li>`).join("")}</ol>`;

let DSEEN = null;
function drawer(c) {
  const ds = doneSet(), x = st(c, ds), fresh = DSEEN !== c; DSEEN = c;
  return `<div class="scrim ${fresh ? "in" : ""}" data-act="closedrawer"></div>
  <aside class="drawer ${fresh ? "in" : ""}" role="dialog" aria-modal="true" aria-labelledby="dr-t">
    <div class="drawer-h"><div class="grow"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="badge b-plain ltr">${c}</span>${badge(x)}</div><h2 id="dr-t" style="margin-top:10px">${esc(cname(c))}</h2></div>
      <button class="btn icon ghost" data-act="closedrawer" aria-label="${esc(t("course.close"))}">${ic("x")}</button></div>
    <div class="drawer-b">
      <div class="kv"><div><small>${t("profile.level")}</small><b>${t("yearOrdinal")[C[c].level - 1]}</b></div><div><small>${t("catShort." + C[c].cat)}</small><b>${t("credits", { n: C[c].cr })}</b></div><div><small>${t("course.chapters")}</small><b>${C[c].ch.length}</b></div></div>
      <p>${esc(cdesc(c))}</p>
      ${prereqBlock(c, ds)}
      <div class="sect"><h3>${t("course.chapters")}</h3>${chaptersList(c)}</div>
      ${toggleBlock(c, ds)}
    </div>
    <div class="drawer-f"><a class="btn primary" href="#course-${lc(c)}">${ic("sparkles")}${t("course.ai")}</a><a class="btn" href="#course-${lc(c)}-community">${ic("users-round")}${t("course.community")}</a><a class="btn" href="#course-${lc(c)}-materials">${ic("folder-open")}${t("course.materials")}</a><a class="btn" href="#course-${lc(c)}-practice">${ic("target")}${t("course.practice")}</a></div>
  </aside>`;
}

/* ── courses ───────────────────────────────────────────────────────────── */
function coursesView() {
  const ds = doneSet(), s = stats(), cur = current();
  const tabs = ["all", "open", "done", "locked"].map((f) => `<button class="chip" data-act="cf" data-arg="${f}" aria-pressed="${CF === f}">${f === "all" ? t("plan.filterAll") : t("status." + f)} <span class="muted">${f === "all" ? spec().courses.length : s.n[f]}</span></button>`).join("");
  const cs = spec().courses.filter((c) => CF === "all" || st(c, ds) === CF);
  return `<div class="page-h"><div><h1>${t("courses.title")}</h1><p>${t("courses.sub")}</p></div><a class="btn" href="#plan">${ic("git-fork")}${t("nav.plan")}</a></div>
    ${storyStrip()}
    <div class="filters scroll" role="group" style="margin:6px 0 16px">${tabs}</div>
    ${cs.length ? `<div class="cgrid">${cs.map((c) => ccard(c, ds)).join("")}</div>` : `<div class="empty">${t("courses.empty")}</div>`}`;
}

/* ── course page ───────────────────────────────────────────────────────── */
function courseView(c, tab) {
  const ds = doneSet(), x = st(c, ds);
  const tabs = [["ai", "", "sparkles"], ["community", "-community", "users-round"], ["materials", "-materials", "folder-open"], ["practice", "-practice", "target"], ["exam", "-exam", "alarm-clock"], ["about", "-about", "info"]]
    .map(([k, suf, i]) => `<a href="#course-${lc(c)}${suf}" ${tab === k ? 'aria-current="page"' : ""}>${ic(i)}${k === "exam" ? t("exam.tab") : t("course." + k)}</a>`).join("");
  let body = "";
  if (tab === "materials") body = materialsTab(c);
  else if (tab === "ai") body = aiTab(c);
  else if (tab === "practice") body = practiceTab(c);
  else if (tab === "exam") body = examTab(c);
  else if (tab === "community") body = `<div class="cgrid2"><div>${composerBar({ comm: lc(c), course: c })}${feedHTML(allPosts().filter((p) => p.comm === lc(c) || p.course === c))}</div><aside>${faqBlock(c)}<section class="card"><h3 class="mb">${t("comm.rulesT")}</h3><ol class="rules"><li>${t("comm.r1")}</li><li>${t("comm.r2")}</li><li>${t("comm.r3")}</li></ol></section>${D.convos.find((g) => g.course === c) ? `<a class="card crow-l" href="#m-${D.convos.find((g) => g.course === c).id}" style="margin-top:12px"><span class="cic k-course">${ic("messages-square")}</span><span class="tx"><b>${t("comm.group")}</b><small>${t("msg.course")}</small></span></a>` : ""}</aside></div>`;
  else body = `<div class="grid g-dash">
      <section class="card"><h2 style="margin-bottom:10px">${t("course.about")}</h2><p>${esc(cdesc(c))}</p>
        <div class="kv" style="margin:18px 0"><div><small>${t("profile.level")}</small><b>${t("yearOrdinal")[C[c].level - 1]}</b></div><div><small>${t("catShort." + C[c].cat)}</small><b>${t("credits", { n: C[c].cr })}</b></div><div><small>${t("req.compulsory")} / ${t("req.elective")}</small><b>${isElective(c) ? t("req.elective") : t("req.compulsory")}</b></div></div>
        <h3 style="margin-bottom:10px">${t("course.chapters")}</h3>${chaptersList(c)}</section>
      <section class="card" style="display:flex;flex-direction:column;gap:18px">${prereqBlock(c, ds)}${toggleBlock(c, ds)}</section></div>${tipsBlock(c)}`;
  return `<a class="crumb" href="#courses">${ic(ar() ? "arrow-right" : "arrow-left")}${t("nav.courses")}</a>
    <div class="chead" style="--cc:${courseCol(c)}">${courseArt(c)}${shape3d(c)}<div class="chead-ic" style="--ch:${courseHue(c)};--cc:${courseCol(c)};view-transition-name:course-hero">${ic(courseIcon(c))}</div><div class="grow"><div class="m" style="margin:0 0 6px"><span class="badge b-plain ltr">${c}</span>${badge(x)}<span class="muted small">${t("credits", { n: C[c].cr })}</span>${trust("demo")}</div><h1>${esc(cname(c))}</h1></div></div>
    <nav class="tabs" aria-label="${esc(cname(c))}">${tabs}</nav>${body}`;
}

function materialsTab(c) {
  const all = files(c), sel = MATCH[c] ?? "all";
  const chips = `<button class="chip" data-act="match" data-arg="${c}|all" aria-pressed="${sel === "all"}">${t("mat.allChapters")}</button>` + C[c].ch.map((_, i) => `<button class="chip" data-act="match" data-arg="${c}|${i}" aria-pressed="${String(sel) === String(i)}">${t("course.chapter", { n: i + 1 })}</button>`).join("");
  const groups = C[c].ch.map((_, i) => i).filter((i) => sel === "all" || String(sel) === String(i)).map((i) => `<div class="chgroup"><h3><span class="badge b-plain">${t("course.chapter", { n: i + 1 })}</span>${esc(chname(c, i))}</h3><div class="files">${all.filter((f) => f.i === i).map((f) => `
      <div class="file"><span class="ft ${f.type}">${ftLabel[f.type]}</span><span class="tx"><b>${esc(fileTitle(f))}</b><small>${fileMeta(f)}</small></span>
      <span class="acts"><button class="btn sm" data-act="file" data-arg="${f.id}">${ic("eye")}${t("mat.openFile")}</button><button class="btn sm ghost" data-act="askfile" data-arg="${f.id}">${ic("sparkles")}${t("mat.askAbout")}</button></span></div>`).join("")}</div></div>`).join("");
  return `<div class="plan-tools"><div class="filters scroll" role="group" aria-label="${esc(t("mat.filter"))}">${chips}</div><span class="row-btns"><button class="btn sm ${S.offline.includes(c) ? "" : "ghost"}" data-act="offline" data-arg="${c}" aria-pressed="${S.offline.includes(c)}">${ic(S.offline.includes(c) ? "check" : "cloud-download")}${S.offline.includes(c) ? t("off.savedBadge") : t("off.save")}</button><button class="btn sm" data-act="upload">${ic("upload")}${t("mat.upload")}</button></span></div>
    <p class="note">${ic("info")}${t("mat.preview")}</p>${groups}`;
}

/* modals: file viewer, reset, composer, report, cross-university join */
let SEEN = null; // animate a modal only when it first opens, not on every re-render
function modal() {
  const html = modalInner(), fresh = SEEN !== MODAL; SEEN = MODAL;
  return fresh ? html.replace('class="modal', 'class="modal in') : html;
}
function modalInner() {
  const k = MODAL.kind;
  if (k === "reset") return dialog("rs", t("set.resetQ"), `<p>${t("set.resetB")}</p>`, `<button class="btn" data-act="closemodal">${t("set.cancel")}</button><button class="btn primary" data-act="doreset">${t("set.confirm")}</button>`);
  if (k === "cross") return dialog("cx", t("comm.crossT"), `<p>${t("comm.crossB")}</p>`, `<button class="btn" data-act="closemodal">${t("set.cancel")}</button><button class="btn primary" data-act="crossok" data-arg="${MODAL.id}">${t("comm.crossOk")}</button>`);
  if (k === "report") return dialog("rp", t("report.title"), `<fieldset class="radios col"><legend class="muted small">${t("report.why")}</legend>${[1, 2, 3, 4, 5].map((i) => `<label for="rr${i}"><input type="radio" name="rr" id="rr${i}" value="${i}" ${i === 1 ? "checked" : ""}>${t("report.r" + i)}</label>`).join("")}</fieldset>`, `<button class="btn" data-act="closemodal">${t("set.cancel")}</button><button class="btn primary danger-bg" data-act="doreport" data-arg="${MODAL.id}">${t("report.send")}</button>`);
  if (k === "compose") return composeModal();
  const ex = extraModal(k); if (ex) return ex;
  const f = fileById(MODAL.id), pages = f.type === "pdf" ? 3 : f.type === "ppt" ? 3 : 1, pg = MODAL.page;
  const wide = f.type === "ppt";
  const lines = (n, w) => Array.from({ length: n }, (_, i) => `<div class="ln" style="width:${w - ((i * 17) % 30)}%"></div>`).join("");
  const page = pg === 1
    ? `<span class="stamp">${t("demo")}</span><h2>${esc(fileTitle(f))}</h2><p style="color:#3A5C8C">${esc(cname(f.code))} · <span class="ltr">${f.code}</span></p>${lines(wide ? 2 : 5, 96)}<div class="fig">${ic(wide ? "presentation" : "file-text")}</div>${wide ? "" : lines(4, 90)}`
    : `<span class="stamp">${t("demo")}</span><h2 style="font-size:18px">${esc(chname(f.code, f.i))} · ${pg}</h2>${lines(wide ? 3 : 7, 95)}${pg === 2 ? `<div class="fig">${ic("bar-chart-3")}</div>` : lines(5, 85)}`;
  return `<div class="modal" data-act="closemodal"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="fv-t" data-stop="1">
    <div class="sheet-h"><span class="ft ${f.type}" style="width:36px;height:42px;border-radius:8px;display:grid;place-items:center;color:#FFFFFF;font-size:10px;font-weight:800">${ftLabel[f.type]}</span><div class="grow"><b id="fv-t">${esc(fileTitle(f))}</b><small>${fileMeta(f)}</small></div><button class="btn icon ghost" data-act="closemodal" aria-label="${esc(t("course.close"))}">${ic("x")}</button></div>
    <div class="sheet-b"><div class="paper ${wide ? "wide" : ""}">${page}</div><p class="note" style="justify-content:center;margin-top:14px">${ic("info")}${t("mat.preview")}</p></div>
    <div class="sheet-f"><div style="display:flex;align-items:center;gap:8px">${pages > 1 ? `<button class="btn icon sm" data-act="fpage" data-arg="-1" ${pg === 1 ? "disabled" : ""} aria-label="${esc(t("mat.prev"))}">${ic(ar() ? "chevron-right" : "chevron-left")}</button><span class="muted small">${t("mat.page", { n: pg, total: pages })}</span><button class="btn icon sm" data-act="fpage" data-arg="1" ${pg === pages ? "disabled" : ""} aria-label="${esc(t("mat.next"))}">${ic(ar() ? "chevron-left" : "chevron-right")}</button>` : ""}</div>
      ${S.role === "student" ? `<button class="btn primary sm" data-act="askfile" data-arg="${f.id}">${ic("sparkles")}${t("mat.askAbout")}</button>` : ""}</div>
  </div></div>`;
}
function dialog(id, title, body, foot) {
  return `<div class="modal" data-act="closemodal"><div class="sheet sm dialog" role="alertdialog" aria-modal="true" aria-labelledby="${id}-t" data-stop="1"><div class="sheet-b plain"><h2 id="${id}-t">${title}</h2>${body}</div><div class="sheet-f end">${foot}</div></div></div>`;
}
function composeTargets() {
  const out = D.communities.filter((c) => S.joined.includes(c.id)).map((c) => [c.id, L(c.name)]);
  const cs = S.role === "prof" ? PROFC : spec().courses.filter((c) => st(c) !== "locked");
  return [...cs.map((c) => [lc(c), `${c} · ${cname(c)}`]), ...out];
}
function composeModal() {
  const m = COMP, ty = m.type;
  const types = (S.role === "prof" ? [["announcement", "megaphone", "comp.announce"], ["post", "message-square", "feed.post"], ["photo", "image", "feed.photo"]] : [["post", "message-square", "feed.post"], ["question", "circle-help", "feed.q"], ["achievement", "award", "feed.ach"], ["photo", "image", "feed.photo"]])
    .map(([k, i, l]) => `<button type="button" data-act="ctype" data-arg="${k}" aria-pressed="${ty === k}">${ic(i)}<span>${t(l)}</span></button>`).join("");
  const targets = composeTargets(), courses = S.role === "prof" ? PROFC : spec().courses.filter((c) => st(c) !== "locked");
  const err = m.err ? `<p class="ferr" role="alert">${ic("alert-circle")}${t("comp." + m.err)}</p>` : "";
  const title = ty === "achievement" ? t("comp.titleAch") : ty === "announcement" ? t("comp.titleAnn") : t("comp.title");
  return `<div class="modal" data-act="closemodal"><form class="sheet md" role="dialog" aria-modal="true" aria-labelledby="cp-t" data-stop="1" data-form="compose">
    <div class="sheet-h">${av(myId())}<div class="grow"><b id="cp-t">${title}</b><small>${esc(pname(myId()))}</small></div><button type="button" class="btn icon ghost" data-act="closemodal" aria-label="${esc(t("course.close"))}">${ic("x")}</button></div>
    <div class="sheet-b plain comp">
      <div class="seg wide" role="group">${types}</div>
      ${ty === "achievement" ? `<div class="form">
        <label for="cp-title" class="full">${t("comp.achTitle")}<input class="input" id="cp-title" data-comp="title" maxlength="100" value="${esc(m.title)}"></label>
        <label for="cp-kind">${t("comp.achKind")}<select class="input" id="cp-kind" data-comp="kind">${Object.keys(achIcon).map((x) => `<option value="${x}" ${m.kind === x ? "selected" : ""}>${t("comp.kinds." + x)}</option>`).join("")}</select></label>
        <label for="cp-org">${t("comp.achOrg")}<input class="input" id="cp-org" data-comp="org" maxlength="60" value="${esc(m.org)}"></label></div>` : ""}
      <label class="sr" for="cp-text">${t("comp.text")}</label>
      <textarea class="input big" id="cp-text" data-comp="text" rows="4" maxlength="1200" placeholder="${esc(ty === "question" ? t("comp.textQ") : ty === "announcement" ? t("comp.textAnn") : t("comp.text"))}">${esc(m.text)}</textarea>${S.voice && SR ? `<div class="row-btns">${micBtn("cp-text")}<small class="muted">${t("voice.btn")}</small></div>` : ""}<div id="dups">${dupsHTML()}</div>
      ${ty === "photo" ? `<div class="photo-in">${m.img ? `<img src="${m.img}" alt="">` : ""}<label class="btn" for="cp-file">${ic("image-plus")}${m.img ? t("comp.changePhoto") : t("comp.addPhoto")}</label><input class="sr" id="cp-file" type="file" accept="image/png,image/jpeg,image/webp"><small class="muted">${t("comp.photoHint")}</small></div>` : ""}
      ${ty === "achievement" ? `<p class="note">${ic("info")}${t("post.selfReported")}</p>` : ""}
      <div class="form">
        ${ty === "question" || ty === "announcement" ? `<label for="cp-course">${t("comp.course")}<select class="input" id="cp-course" data-comp="course">${ty === "question" ? `<option value="">${t("comp.noCourse")}</option>` : ""}${courses.map((c) => `<option value="${c}" ${m.course === c ? "selected" : ""}>${c} · ${esc(cname(c))}</option>`).join("")}</select></label>` : ""}
        <label for="cp-where">${t("comp.where")}<select class="input" id="cp-where" data-comp="comm">${targets.map(([v, l]) => `<option value="${v}" ${m.comm === v ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
      </div>${err}
    </div>
    <div class="sheet-f end"><button type="button" class="btn" data-act="closemodal">${t("comp.cancel")}</button><button class="btn primary" type="submit">${ic("send-horizontal")}${t("comp.publish")}</button></div>
  </form></div>`;
}
function openCompose(type, cm, course) {
  const targets = composeTargets().map(([v]) => v);
  if (type === "announcement" && !course) course = PROFC[0];
  const commId = cm || (course ? lc(course) : type === "achievement" ? (S.joined.includes(S.spec) ? S.spec : "uni") : "uni");
  COMP = { type, text: "", title: "", kind: "cert", org: "", course: course || "", comm: targets.includes(commId) ? commId : targets[0], img: null, err: null };
  MODAL = { kind: "compose" }; MENU = null; render();
  setTimeout(() => document.getElementById(type === "achievement" ? "cp-title" : "cp-text")?.focus(), 30);
}
function publish() {
  const m = COMP;
  if (m.type === "achievement" && !m.title.trim()) m.err = "errTitle";
  else if (m.type === "photo" && !m.img) m.err = "errPhoto";
  else if (m.type !== "achievement" && m.type !== "photo" && !m.text.trim()) m.err = "errText";
  else m.err = null;
  if (m.err) { render(); return; }
  const id = "u" + Date.now();
  const p = { id, type: m.type, by: myId(), ts: Date.now(), comm: m.comm, text: m.text.trim(), helpful: 0, comments: [] };
  if ((m.type === "question" || m.type === "announcement") && m.course) { p.course = m.course; }
  if (m.type === "achievement") {
    p.ach = { kind: m.kind, title: m.title.trim(), org: m.org.trim(), year: new Date().getFullYear() };
    if (S.role === "student") S.ach.unshift(p.ach);
  }
  if (m.type === "photo") IMG[id] = m.img;
  S.posts.unshift(p); markDay("post"); save();
  MODAL = null; COMP = null; FEEDF = "all"; render(); toast(t("comp.done"));
  document.getElementById("post-" + id)?.scrollIntoView({ block: "center", behavior: "smooth" });
}
function readPhoto(file) {
  if (!file) return;
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { COMP.err = "errType"; render(); return; }
  if (file.size > 8 * 1024 * 1024) { COMP.err = "errBig"; render(); return; }
  const url = URL.createObjectURL(file), im = new Image();
  im.onload = () => {
    const k = Math.min(1, 1100 / Math.max(im.width, im.height)), cv = document.createElement("canvas");
    cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
    cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
    URL.revokeObjectURL(url);
    COMP.img = cv.toDataURL("image/jpeg", 0.86); COMP.err = null; render();
  };
  im.onerror = () => { URL.revokeObjectURL(url); COMP.err = "errType"; render(); };
  im.src = url;
}

/* AI assistant (simulated) */
const threads = (c) => (S.chats[c] ??= []);
function aiTab(c) {
  const th = threads(c), cur = th.find((x) => x.id === CHAT[c]) || th[0];
  if (cur) CHAT[c] = cur.id;
  const list = `<div class="threads"><button class="t" data-act="newchat" data-arg="${c}">${ic("plus")}<span>${t("ai.newChat")}</span></button>${th.map((x) => `<button class="t" data-act="selchat" data-arg="${c}|${x.id}" aria-current="${cur && x.id === cur.id}">${ic("message-square")}<span>${esc(x.title)}</span></button>`).join("")}</div>`;
  const sugg = [t("ai.s1", { n: 1 }), t("ai.s2", { ch: chname(c, 1) }), t("ai.s3", { ch: chname(c, 2) }), t("ai.s4")];
  const msgs = cur && cur.msgs.length
    ? cur.msgs.map((m) => m.role === "me"
        ? `<div class="msg me"><div class="bub">${esc(m.text)}</div></div>`
        : m.pending
          ? `<div class="msg bot"><span class="av bot">${ic("sparkles")}</span><div class="bub"><span class="typing" aria-label="${esc(t("ai.thinking"))}"><i></i><i></i><i></i></span> <span class="muted small">${t("ai.thinking")}</span></div></div>`
          : m.nf ? `<div class="msg bot"><span class="av bot">${ic("sparkles")}</span><div><div class="bub">${esc(m.text)}<div class="srcs"><span class="lab">${trust("unverified")}</span><button class="btn sm" data-act="askcomm" data-arg="${c}|${esc(m.q)}">${ic("users-round")}${t("ai.askComm")}</button></div></div></div></div>`
          : `<div class="msg bot"><span class="av bot">${ic("sparkles")}</span><div><div class="bub">${esc(m.text).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")}${m.rep != null ? `<div class="repeat">${ic("repeat")}<span>${t("ai.repeat", { ch: esc(chname(c, m.rep)), n: S.askN[c + "~" + m.rep] })}</span>${D.questions[c] ? `<button class="btn sm primary" data-act="repeatpr" data-arg="${c}|${m.rep}">${t("ai.repeatGo")}</button>` : ""}</div>` : ""}<div class="srcs">${trust("ai", t("ai.aiTrust"))}<span class="lab">${ic("book-marked")}${t("ai.sources")} · ${t("ai.sourceNote")}</span>${m.src.map((id, i) => `<button class="src" data-act="file" data-arg="${id}"><b>[${i + 1}]</b>${esc(fileTitle(fileById(id)))}${i === 0 && m.slide ? ` · ${t("ai.slide", { l: m.slide[0], s: m.slide[1] })}` : ""}</button>`).join("")}</div></div></div></div>`).join("")
    : `<div class="empty" style="margin:auto">${illo("chat")}<h3>${t("ai.emptyT", { course: esc(cname(c)) })}</h3><p style="max-width:440px">${t("ai.emptyB")}</p><p class="small" style="margin-top:6px">${t("ai.suggested")}</p>
        <div class="sugs">${sugg.map((q) => `<button data-act="sug" data-arg="${esc(q)}">${esc(q)}</button>`).join("")}</div></div>`;
  return `<div class="chat">${list}<section class="conv" aria-label="${esc(t("ai.title"))}">
    <div class="conv-h"><span class="av bot">${ic("sparkles")}</span><div class="grow"><b>${t("course.chatWith", { c: esc(cname(c)) })}</b><small class="muted"><span class="ltr">${c}</span> · ${t("course.chapters")}: ${C[c].ch.length}</small></div><span class="badge b-demo">${ic("flask-conical")}<span class="hide-sm">${t("ai.simulated")}</span><span class="show-sm">${t("demo")}</span></span></div>
    <div class="msgs" id="msgs" aria-live="polite">${msgs}</div>
    <form class="composer" data-form="chat" data-arg="${c}"><label class="sr" for="composer">${t("ai.placeholder")}</label><textarea id="composer" rows="1" placeholder="${esc(t("ai.placeholder"))}">${esc(DRAFT[c] || "")}</textarea>${micBtn("composer")}<button class="btn primary icon" type="submit" aria-label="${esc(t("ai.send"))}">${ic("send-horizontal")}</button></form>
  </section></div>`;
}
function send(c, text) {
  text = text.trim();
  if (!text) return;
  let th = threads(c).find((x) => x.id === CHAT[c]);
  if (!th) { th = { id: "t" + Date.now(), title: text.slice(0, 42), msgs: [] }; S.chats[c].unshift(th); CHAT[c] = th.id; }
  th.msgs.push({ role: "me", text });
  const pending = { role: "bot", pending: true };
  th.msgs.push(pending);
  DRAFT[c] = "";
  render(); focusComposer();
  setTimeout(() => {
    const lang = S.aiLang === "auto" ? (/[\u0600-\u06FF]/.test(text) ? "ar" : "en") : S.aiLang;
    const words = text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3);
    let k = C[c].ch.findIndex((_, i) => words.some((w) => (chname(c, i, "en") + " " + chname(c, i, "ar")).toLowerCase().includes(w)));
    const num = text.match(/\d+/); if (k < 0 && num && +num[0] >= 1 && +num[0] <= C[c].ch.length) k = +num[0] - 1;
    const generic = /summar|lectur|chapter|exam|review|ملخص|لخص|محاضر|فصل|امتحان|راجع|مراجع|course|المادة/i.test(text);
    if (k < 0 && !generic && words.length) {
      Object.assign(pending, { pending: false, nf: true, q: text, text: t("ai.notFound", { q: text }, lang), src: [] });
      markDay("tutor"); save(); if (parse().v === "course") { render(); focusComposer(); } return;
    }
    if (k < 0) k = 0;
    th.ch ??= k;
    const key = c + "~" + k; S.askN[key] = (S.askN[key] || 0) + 1;
    const reply = t("ai.reply", { q: text, course: cname(c, lang), ch: chname(c, k, lang) }, lang);
    Object.assign(pending, { pending: false, text: reply, src: [`${c}~${k}~pdf`, `${c}~${k}~sum`], slide: [k + 1, 2 + (text.length % 11)], rep: S.askN[key] >= 3 && S.askN[key] % 3 === 0 ? k : null });
    markDay("tutor");
    save();
    if (parse().v === "course") { render(); focusComposer(); }
  }, 1100);
  save();
}
function focusComposer() { const el = document.getElementById("composer"); if (el && matchMedia("(min-width:961px)").matches) el.focus(); }

/* practice */
function practiceTab(c) {
  const bank = D.questions[c];
  if (!bank) return `<div class="card"><div class="empty"><div class="ic">${ic("target")}</div><h3>${t("pr.noneT")}</h3><p style="max-width:520px">${t("pr.noneB")}</p>
    <div class="sugs">${Object.keys(D.questions).filter((q) => inPlan(q)).map((q) => `<a class="btn sm" href="#course-${lc(q)}-practice">${esc(cname(q))}</a>`).join("")}</div></div></div>`;
  const p = (P[c] ??= { step: "setup", chs: [], d: "any", type: "any", n: 5 });
  if (p.step === "q") return questionView(c, p);
  if (p.step === "done") return resultView(c, p);
  const chip = (key, val, label, extra = "") => `<button type="button" class="chip" data-act="propt" data-arg="${c}|${key}|${val}" aria-pressed="${key === "chs" ? (val === "all" ? p.chs.length === 0 : p.chs.includes(+val)) : String(p[key]) === String(val)}" ${extra}>${label}</button>`;
  return `<section class="card narrow">
    <div class="card-h"><h2>${t("pr.title")}</h2><span class="badge b-demo">${t("pr.sample")}</span></div>
    <div class="field"><span class="lab">${t("pr.chapters")}</span><div class="opts">${chip("chs", "all", t("mat.allChapters"))}${C[c].ch.map((_, i) => chip("chs", i, `${i + 1}. ${esc(chname(c, i))}`)).join("")}</div></div>
    <div class="field"><span class="lab">${t("pr.difficulty")}</span><div class="opts">${["any", "easy", "medium", "hard"].map((d) => chip("d", d, t("pr." + d))).join("")}</div></div>
    <div class="field"><span class="lab">${t("pr.type")}</span><div class="opts">${["any", "mcq", "tf"].map((d) => chip("type", d, t("pr." + d))).join("")}<button type="button" class="chip" disabled aria-describedby="short-n">${t("pr.short")}</button></div><span class="muted small" id="short-n">${t("pr.shortNote")}</span></div>
    <div class="field"><span class="lab">${t("pr.count")}</span><div class="opts">${[3, 5, 10].map((n) => chip("n", n, String(n))).join("")}</div></div>
    ${p.err ? `<div class="callout" style="margin-bottom:14px">${ic("info")}${t("pr.noneMatch")}</div>` : ""}
    <button class="btn primary" data-act="prstart" data-arg="${c}">${ic("play")}${t("pr.start")}</button></section>`;
}
function qtext(c, qi) { return D.questions[c][qi][S.lang]; }
function optionsFor(c, item) {
  const q = D.questions[c][item.qi];
  if (q.type === "tf") return [[true, t("pr.trueL")], [false, t("pr.falseL")]];
  return item.order.map((oi) => [oi, q[S.lang].o[oi]]);
}
function questionView(c, p) {
  const item = p.qs[p.i], q = D.questions[c][item.qi], txt = qtext(c, item.qi);
  const correct = q.a;
  const opts = optionsFor(c, item).map(([val, label], k) => {
    const pressed = item.pick === val;
    const cls = item.checked ? (val === correct ? "right" : pressed ? "wrong" : "") : "";
    return `<button data-act="prpick" data-arg="${c}|${k}" aria-pressed="${pressed}" class="${cls}" ${item.checked ? "disabled" : ""}><span class="k">${q.type === "tf" ? (val ? "✓" : "✗") : "ABCD"[k]}</span><span>${esc(label)}</span></button>`;
  }).join("");
  const last = p.i === p.qs.length - 1;
  return `<section class="card narrow">
    <div class="card-h"><span class="muted">${t("pr.q", { n: p.i + 1, total: p.qs.length })}</span><span style="display:flex;gap:6px;flex-wrap:wrap"><span class="badge b-plain">${t("course.chapter", { n: q.ch + 1 })}</span><span class="badge b-plain">${t("pr." + q.d)}</span></span></div>
    <div class="qprog"><i style="width:${((p.i + (item.checked ? 1 : 0)) / p.qs.length) * 100}%"></i></div>
    <h2 style="font-size:20px;line-height:1.4">${esc(txt.q)}</h2>
    <div class="ans" role="group">${opts}</div>
    ${item.checked ? `<div class="expl"><b style="color:${item.pick === correct ? "var(--ok)" : "var(--danger)"}">${item.pick === correct ? t("pr.correct") : t("pr.wrong")}.</b> ${esc(txt.e)}</div>` : ""}
    <div style="display:flex;justify-content:flex-end;margin-top:18px">${item.checked
      ? `<button class="btn primary" data-act="prnext" data-arg="${c}">${last ? t("pr.finish") : t("pr.next")}${ic(ar() ? "arrow-left" : "arrow-right")}</button>`
      : `<button class="btn primary" data-act="prcheck" data-arg="${c}" ${item.pick === null ? "disabled" : ""}>${t("pr.check")}</button>`}</div></section>`;
}
function resultView(c, p) {
  const score = p.qs.filter((x) => x.pick === D.questions[c][x.qi].a).length, pct = Math.round((score / p.qs.length) * 100);
  const rev = p.qs.map((x, i) => {
    const q = D.questions[c][x.qi], ok = x.pick === q.a, txt = qtext(c, x.qi);
    const ans = q.type === "tf" ? (q.a ? t("pr.trueL") : t("pr.falseL")) : txt.o[q.a];
    return `<div class="row"><span class="ic ${ok ? "ic-done" : "ic-locked"}">${ic(ok ? "check" : "x")}</span><span class="tx"><b>${i + 1}. ${esc(txt.q)}</b><small>${esc(ans)}</small></span></div>`;
  }).join("");
  return `<section class="card narrow"><div class="score"><div class="ring">${ring(pct, 110, 11, pct >= 60 ? "var(--ok)" : "var(--primary)", "var(--surface2)")}<div class="lbl"><b>${pct}%</b></div></div>
    <div><h2>${t("pr.resultT", { score, total: p.qs.length })}</h2><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn primary" data-act="pragain" data-arg="${c}">${ic("rotate-ccw")}${t("pr.again")}</button><button class="btn" data-act="prchange" data-arg="${c}">${ic("sliders-horizontal")}${t("pr.change")}</button></div></div></div>
    <h3 style="margin:22px 0 10px">${t("pr.review")}</h3><div class="list">${rev}</div></section>`;
}
function startPractice(c) {
  const p = P[c], bank = D.questions[c];
  let idx = bank.map((_, i) => i).filter((i) => (p.chs.length === 0 || p.chs.includes(bank[i].ch)) && (p.d === "any" || bank[i].d === p.d) && (p.type === "any" || bank[i].type === p.type));
  if (!idx.length) { p.err = true; return; }
  idx = idx.sort(() => Math.random() - 0.5).slice(0, p.n);
  p.err = false; p.step = "q"; p.i = 0;
  p.qs = idx.map((qi) => ({ qi, pick: null, checked: false, order: bank[qi].type === "mcq" ? bank[qi].en.o.map((_, k) => k).sort(() => Math.random() - 0.5) : null }));
}

/* ── search ────────────────────────────────────────────────────────────── */
const norm = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[\u064B-\u065F\u0670]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
function searchResults() {
  const q = norm(SQ.trim());
  if (!q) {
    const pop = ["RevPAR", chname("HM302", 3), cname("F104")];
    return `<div class="empty">${illo("search")}<p>${t("search.start")}</p><p class="small">${t("search.popular")}</p><div class="sugs">${pop.map((p) => `<button data-act="sq" data-arg="${esc(p)}">${esc(p)}</button>`).join("")}</div></div>`;
  }
  const ds = doneSet(), cs = [], chs = [], fs = [];
  for (const c of spec().courses) {
    if (smatch(cname(c, "en") + " " + cname(c, "ar") + " " + c, q)) cs.push(c);
    C[c].ch.forEach((_, i) => { if (smatch(chname(c, i, "en") + " " + chname(c, i, "ar"), q)) chs.push([c, i]); });
    for (const f of files(c)) if (smatch(fileTitle(f), q) && fs.length < 12) fs.push(f);
  }
  const ppl = Object.keys(D.people).filter((id) => smatch(D.people[id].name.en + " " + D.people[id].name.ar + " " + L(D.people[id].title), q));
  const ps = allPosts().filter(visible).filter((p) => smatch(ptext(p) + " " + (p.course || ""), q)).slice(0, 6);
  const cms = D.communities.filter((c) => smatch(c.name.en + " " + c.name.ar, q));
  if (!cs.length && !chs.length && !fs.length && !ppl.length && !ps.length && !cms.length) return `<div class="empty">${illo("search")}<p>${t("search.none", { q: esc(SQ) })}</p></div>`;
  const sec = (title, n, body) => (n ? `<section style="margin-top:22px"><h3 style="margin-bottom:10px">${title} <span class="muted small">${n}</span></h3>${body}</section>` : "");
  return sec(t("search.courses"), cs.length, `<div class="cgrid">${cs.map((c) => ccard(c, ds)).join("")}</div>`)
    + sec(t("search.people"), ppl.length, `<div class="list">${ppl.map((id) => `<a class="row" href="#u-${id}">${av(id)}<span class="tx"><b>${esc(pname(id))} ${roleBadge(id)}</b><small>${esc(L(D.people[id].title))}</small></span>${ic(ar() ? "chevron-left" : "chevron-right")}</a>`).join("")}</div>`)
    + sec(t("search.comms"), cms.length, `<div class="list">${cms.map(commRow).join("")}</div>`)
    + sec(t("search.posts"), ps.length, feedHTML(ps))
    + sec(t("search.chapters"), chs.length, `<div class="list">${chs.map(([c, i]) => `<a class="row" href="#course-${lc(c)}-materials" data-act="matgo" data-arg="${c}|${i}"><span class="ic ic-open">${ic("bookmark")}</span><span class="tx"><b>${esc(chname(c, i))}</b><small>${t("course.chapter", { n: i + 1 })} · ${esc(cname(c))}</small></span>${ic(ar() ? "chevron-left" : "chevron-right")}</a>`).join("")}</div>`)
    + sec(t("search.materials"), fs.length, `<div class="files">${fs.map((f) => `<div class="file"><span class="ft ${f.type}">${ftLabel[f.type]}</span><span class="tx"><b>${esc(fileTitle(f))}</b><small>${esc(cname(f.code))}</small></span><span class="acts"><button class="btn sm" data-act="file" data-arg="${f.id}">${ic("eye")}${t("mat.openFile")}</button></span></div>`).join("")}</div>`);
}
function searchView() {
  return `<div class="page-h"><div><h1>${t("search.title")}</h1></div></div>
    <div class="searchbox">${ic("search")}<label class="sr" for="q">${t("search.title")}</label><input class="input" id="q" type="search" autocomplete="off" placeholder="${esc(t("search.placeholder"))}" value="${esc(SQ)}"></div>
    <p class="note" style="margin-top:10px">${ic("info")}<span>${t("search.smart")}</span></p><div id="results">${searchResults()}</div>`;
}

/* ── privacy & settings ────────────────────────────────────────────────── */
const radio = (name, val, label, cur, attr = "") => `<label for="${name}-${val}"><input type="radio" id="${name}-${val}" name="${name}" value="${val}" ${cur === val ? "checked" : ""} ${attr}>${label}</label>`;
function privacyView() {
  const pv = S.privacy;
  const tog = (k, label) => `<div class="switch"><label for="pv-${k}">${label}</label><input class="tog" type="checkbox" id="pv-${k}" data-priv="${k}" ${pv[k] ? "checked" : ""}></div>`;
  return `<div class="page-h"><div><h1>${t("priv.title")}</h1><p>${t("priv.sub")}</p></div><a class="btn" href="#profile" data-act="viewas-go">${ic("eye")}${t("me.viewAs")}</a></div>
    <div class="grid g-2">
      <section class="card"><h2>${t("priv.profile")}</h2><div class="radios col" style="margin-top:12px">${radio("pvp", "university", t("priv.pUni"), pv.profile, 'data-priv="profile"')}${radio("pvp", "all", t("priv.pAll"), pv.profile, 'data-priv="profile"')}${radio("pvp", "me", t("priv.pMe"), pv.profile, 'data-priv="profile"')}</div>
        <h2 style="margin-top:22px">${t("priv.messages")}</h2><div class="radios col" style="margin-top:12px">${[["courses", "mCourses"], ["university", "mUni"], ["all", "mAll"], ["none", "mNone"]].map(([v, l]) => radio("pvm", v, t("priv." + l), pv.messages, 'data-priv="messages"')).join("")}</div></section>
      <section class="card">${tog("courses", t("priv.showCourses"))}${tog("progress", t("priv.showProgress"))}${tog("online", t("priv.online"))}${tog("receipts", t("priv.receipts"))}${tog("cross", t("priv.cross"))}</section>
      <section class="card"><h2 class="mb">${t("trust.title")}</h2><p class="muted small" style="margin-bottom:12px">${t("trust.b")}</p><div class="chips">${Object.keys(TRUSTI).map((k) => trust(k)).join("")}</div></section>
      <section class="card"><h2 class="mb">${t("priv.never")}</h2><ul class="checks">${[1, 2, 3, 4].map((i) => `<li>${ic("eye-off")}${t("priv.n" + i)}</li>`).join("")}</ul></section>
      <section class="card"><h2 class="mb">${t("priv.principles")}</h2><ul class="checks ok">${[1, 2, 3].map((i) => `<li>${ic("check-circle-2")}${t("priv.pr" + i)}</li>`).join("")}</ul>
        <h2 style="margin:20px 0 12px">${t("priv.data")}</h2><div class="row-btns"><button class="btn" data-act="export">${ic("download")}${t("priv.export")}</button><button class="btn" data-act="reset">${ic("trash-2")}${t("priv.del")}</button></div></section>
    </div>`;
}
function prefsView() {
  const tog = (k) => `<div class="switch"><label for="nt-${k}">${t("set.n" + k[0].toUpperCase() + k.slice(1).replace("app", "App"))}</label><input class="tog" type="checkbox" id="nt-${k}" data-set="notif" data-arg="${k}" ${S.notif[k] ? "checked" : ""}></div>`;
  return `<div class="page-h"><div><h1>${t("set.title")}</h1></div></div>
    <div class="grid g-2">
      <section class="card"><h2>${t("set.appearance")}</h2><div class="radios" style="margin-top:14px">${["light", "dark", "system"].map((v) => radio("theme", v, t("theme." + v), S.theme, 'data-set="theme"')).join("")}${radio("theme", "time", t("look.time"), S.theme, 'data-set="theme"')}${radio("theme", "oled", t("look.oled"), S.theme, 'data-set="theme"')}</div>
        <h3 class="sub-h">${t("look.accent")}</h3><div class="swatches" role="radiogroup" aria-label="${esc(t("look.accent"))}">${["blue", "steel", "cyan"].map((v) => `<label class="sw-${v}" for="ac-${v}"><input type="radio" id="ac-${v}" name="accent" value="${v}" data-set="accent" ${S.accent === v ? "checked" : ""}><i></i><span>${t("look.accents." + v)}</span></label>`).join("")}</div>
        <h3 class="sub-h">${t("look.size")}</h3><div class="radios">${["normal", "large"].map((v) => radio("fsize", v, t("look.sizes." + v), S.fontSize, 'data-set="fsize"')).join("")}</div>
        <p class="note" style="margin-top:12px">${ic("info")}<span>${t("look.uniTheme")}</span></p>
        <h2 style="margin-top:24px">${t("set.language")}</h2><p class="muted small" style="margin:4px 0 14px">${t("set.languageHint")}</p><div class="radios">${radio("lang", "ar", "العربية", S.lang, 'data-set="lang"')}${radio("lang", "en", "English", S.lang, 'data-set="lang"')}</div>
        <h2 style="margin-top:24px">${t("set.aiLang")}</h2><div class="radios" style="margin-top:14px">${radio("ailang", "auto", t("set.aiAuto"), S.aiLang, 'data-set="ailang"')}${radio("ailang", "ar", "العربية", S.aiLang, 'data-set="ailang"')}${radio("ailang", "en", "English", S.aiLang, 'data-set="ailang"')}</div></section>
      <section class="card"><h2>${t("set.role")}</h2><p class="muted small" style="margin:4px 0 14px">${t("set.roleB")}</p><div class="radios">${radio("role", "student", t("role.student"), S.role, 'data-set="role"')}${radio("role", "prof", t("role.prof"), S.role, 'data-set="role"')}${radio("role", "uni", t("set.roles.uni"), S.role, 'data-set="role"')}</div>
        <h2 style="margin:24px 0 6px">${t("set.notif")}</h2>${tog("inapp")}${tog("email")}${tog("push")}<p class="note" style="margin-top:10px">${ic("info")}${t("set.nDemo")}</p></section>
      <section class="card"><h2>${t("look.personal")}</h2>
        <h3 class="sub-h">${t("season.title")}</h3><p class="muted small" style="margin:-4px 0 10px">${t("season.b")}</p><div class="radios">${["none", "exam", "grad", "ramadan"].map((v) => radio("season", v, t("season." + v), S.season, 'data-set="season"')).join("")}</div>
        <h3 class="sub-h">${t("look.digits")}</h3><div class="radios">${radio("digits", "latn", `<span data-keep>${t("look.latn")}</span>`, S.digits, 'data-set="digits"')}${radio("digits", "arab", t("look.arab"), S.digits, 'data-set="digits"')}</div><p class="note" style="margin-top:8px">${ic("info")}<span>${t("look.digitsB")}</span></p>
        ${["contrast", "spacing", "sound", "haptics"].map((k) => `<div class="switch"><label for="st-${k}">${t("look." + k)}</label><input class="tog" type="checkbox" id="st-${k}" data-set="${k}" ${S[k] ? "checked" : ""}></div>`).join("")}
        <div class="row-btns" style="margin-top:14px"><button class="btn" data-act="homecfg">${ic("sliders-horizontal")}${t("homecfg.title")}</button><button class="btn" data-act="fxtest">${ic("party-popper")}${t("look.celebrate")}</button></div></section>
      <section class="card"><h2>${t("pwa.title")}</h2><p class="muted" style="margin:8px 0 14px">${t("pwa.b")}</p><div class="row-btns"><button class="btn primary" data-act="install">${ic("download")}${t("pwa.btn")}</button><button class="btn" data-act="notifperm">${ic("bell-ring")}${t("pwa.notif")}</button></div>
        <h2 style="margin-top:24px">${t("gest.title")}</h2><p class="muted small" style="margin-top:8px">${t("gest.b")}</p>
        <h2 style="margin-top:24px">${t("focus.toggle")}</h2><div class="switch"><label for="st-focus">${t("focus.onB")}</label><input class="tog" type="checkbox" id="st-focus" data-set="focus" ${S.focus ? "checked" : ""}></div></section>
      ${easeCard()}
      ${flowCard()}
      <section class="card"><h2>${t("set.about")}</h2><p class="muted" style="margin-top:8px">${t("set.aboutB")}</p><p class="muted" style="margin-top:8px">${t("feed.demoNote")}</p></section>
      <section class="card"><h2>${t("set.reset")}</h2><p class="muted" style="margin:8px 0 14px">${t("set.resetB")}</p><button class="btn" data-act="reset">${ic("rotate-ccw")}${t("set.reset")}</button></section>
    </div>`;
}

/* ── v4 design: course identity, illustrations, motion, seasons, sharing ── */
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const hashN = (s) => [...String(s)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
const CICON = [[/revenue/i, "trending-up"], [/food|beverage/i, "utensils"], [/front office/i, "key-round"], [/housekeep|rooms division/i, "bed-double"], [/marketing/i, "megaphone"], [/law|legal/i, "scale"], [/human/i, "users-round"], [/statist/i, "bar-chart-3"], [/account/i, "calculator"], [/econom/i, "landmark"], [/financ/i, "wallet"], [/arabic|english|language/i, "languages"], [/comput|information/i, "monitor"], [/touris|travel/i, "map"], [/event/i, "party-popper"], [/communic/i, "messages-square"], [/national|civic/i, "flag"], [/project|research|graduat/i, "folder-kanban"], [/hospitality|hotel/i, "concierge-bell"], [/manage|organi/i, "briefcase"]];
const courseIcon = (c) => CICON.find(([r]) => r.test(cname(c, "en")))?.[1] || "book-open";
const CHUES = [252, 274, 296, 322, 14, 32, 168, 192, 216];
const courseHue = (c) => CHUES[hashN(c) % CHUES.length];

/* line illustrations in the brand colours */
function illo(kind) {
  const base = `class="illo" data-k="${kind}" viewBox="0 0 200 130" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round"`;
  const glow = `<circle cx="100" cy="68" r="52" fill="var(--accentSoft)" stroke="none"/>`;
  const spark = (x, y) => `<path d="M${x} ${y - 7}v14M${x - 7} ${y}h14" stroke="var(--cyan)" stroke-width="3"/>`;
  const art = {
    empty: `<path d="M58 62l42-20 42 20-42 20z" fill="var(--surface)" stroke="var(--primary)" stroke-width="3"/><path d="M58 62v30l42 20 42-20V62" stroke="var(--primary)" stroke-width="3" fill="var(--surface)"/><path d="M100 82v30" stroke="var(--primary)" stroke-width="3"/><path d="M58 62l-12 14 42 20 12-14M142 62l12 14-42 20-12-14" stroke="var(--primary)" stroke-width="3" fill="var(--surface2)"/>${spark(150, 30)}${spark(48, 36)}`,
    done: `<rect x="62" y="34" width="70" height="52" rx="10" fill="var(--surface2)" stroke="var(--primary)" stroke-width="3" transform="rotate(-8 97 60)"/><rect x="66" y="40" width="70" height="52" rx="10" fill="var(--surface)" stroke="var(--primary)" stroke-width="3"/><path d="M86 66l10 10 20-20" stroke="var(--ok)" stroke-width="5"/>${spark(150, 32)}${spark(46, 90)}<circle cx="156" cy="88" r="4" fill="var(--violet)" stroke="none"/><circle cx="50" cy="40" r="4" fill="var(--cyan)" stroke="none"/>`,
    chat: `<rect x="44" y="34" width="76" height="46" rx="16" fill="var(--surface)" stroke="var(--primary)" stroke-width="3"/><path d="M62 80l-6 14 18-14" fill="var(--surface)" stroke="var(--primary)" stroke-width="3"/><rect x="88" y="62" width="68" height="40" rx="14" fill="var(--primary)" stroke="none"/><path d="M140 102l8 12-20-12" fill="var(--primary)" stroke="none"/><path d="M60 52h44M60 64h28" stroke="var(--muted)" stroke-width="3"/><path d="M102 80h40M102 90h22" stroke="#FFFFFF" stroke-width="3"/>${spark(160, 36)}`,
    path: `<path d="M34 100C70 100 60 52 100 52s34-30 66-30" stroke="var(--primary)" stroke-width="3" stroke-dasharray="2 9"/><circle cx="34" cy="100" r="9" fill="var(--surface)" stroke="var(--primary)" stroke-width="3"/><circle cx="100" cy="52" r="9" fill="var(--surface)" stroke="var(--primary)" stroke-width="3"/><path d="M160 22v-14l18 7-18 7" fill="var(--cyan)" stroke="var(--cyan)" stroke-width="2"/><path d="M160 8v30" stroke="var(--primary)" stroke-width="3"/><circle cx="34" cy="100" r="3" fill="var(--primary)" stroke="none"/>`,
    calm: `<path d="M128 26a26 26 0 1 0 22 40 22 22 0 0 1-22-40z" fill="var(--cyan)" stroke="none" opacity=".9"/><rect x="56" y="84" width="88" height="12" rx="3" fill="var(--surface)" stroke="var(--primary)" stroke-width="3"/><rect x="62" y="72" width="76" height="12" rx="3" fill="var(--surface2)" stroke="var(--primary)" stroke-width="3"/><rect x="68" y="60" width="64" height="12" rx="3" fill="var(--surface)" stroke="var(--primary)" stroke-width="3"/><circle cx="60" cy="34" r="2.5" fill="var(--primary)" stroke="none"/><circle cx="80" cy="22" r="2" fill="var(--violet)" stroke="none"/>${spark(42, 54)}`,
    search: `<circle cx="92" cy="60" r="28" fill="var(--surface)" stroke="var(--primary)" stroke-width="4"/><path d="M112 80l26 26" stroke="var(--primary)" stroke-width="8"/><path d="M80 52a14 14 0 0 1 14-8" stroke="var(--cyan)" stroke-width="4"/>${spark(152, 32)}${spark(50, 96)}`
  };
  return `<svg ${base}>${glow}${art[kind] || art.empty}</svg>`;
}

/* celebrations (private), sounds and haptics (optional) */
function haptic(ms = 12) { if (S.haptics) try { navigator.vibrate?.(ms); } catch {} }
let AC = null;
function sound(kind) {
  if (!S.sound) return;
  try {
    AC ??= new (window.AudioContext || window.webkitAudioContext)();
    const notes = kind === "win" ? [523, 659, 784] : kind === "bell" ? [880, 660] : kind === "tick" ? [988, 1319] : [660];
    notes.forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime + i * 0.12;
      o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
      o.connect(g).connect(AC.destination); o.start(t0); o.stop(t0 + 0.4); });
  } catch {}
}
function celebrate(msg, big) {
  if (msg) toast(msg);
  if (big) flourish(msg);
  haptic(25); sound("win");
  if (reduced()) return;
  const box = document.createElement("div"), cols = ["var(--primary)", "var(--cyan)", "var(--violet)", "#E3F1F8", "var(--ok)"];
  box.className = "confetti"; box.setAttribute("aria-hidden", "true");
  box.innerHTML = Array.from({ length: 34 }, (_, i) => `<i style="--x:${(Math.random() * 100).toFixed(1)}vw;--d:${(Math.random() * 0.45).toFixed(2)}s;--r:${Math.round(Math.random() * 720 - 360)}deg;--s:${(0.7 + Math.random() * 0.8).toFixed(2)};--c:${cols[i % cols.length]}"></i>`).join("");
  document.body.appendChild(box); setTimeout(() => box.remove(), 2400);
}

/* page transitions: the course circle grows into the course page */
function vt(fn) {
  if (!document.startViewTransition || reduced() || !S.entered) { fn(); return; }
  try { document.startViewTransition(fn); } catch { fn(); }
}
document.addEventListener("click", (e) => {
  const st = e.target.closest("a.story .st-ring, a.story, .ccard [href^='#course-']");
  if (!st) return;
  document.querySelectorAll("[style*=view-transition-name]").forEach((n) => n.style.removeProperty("view-transition-name"));
  const el = st.closest("a.story")?.querySelector(".st-ring") || st.closest(".ccard")?.querySelector(".cc-ic") || st;
  el.style.viewTransitionName = "course-hero";
}, true);

/* digits: Arabic-Indic numerals when chosen (not inside codes, times or inputs) */
const AD = "٠١٢٣٤٥٦٧٨٩";
function applyDigits(root = app) {
  if (!(ar() && S.digits === "arab") || !root) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => /\d/.test(n.nodeValue) && !n.parentElement.closest(".ltr, kbd, code, script, style, input, textarea, [data-keep]") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
  const list = []; while (w.nextNode()) list.push(w.currentNode);
  for (const n of list) n.nodeValue = n.nodeValue.replace(/\d/g, (d) => AD[d]);
}

/* time-of-day greeting and optional seasons */
function sky() { const h = new Date().getHours(); return h >= 5 && h < 12 ? "morning" : h < 17 && h >= 12 ? "day" : h >= 17 && h < 20 ? "evening" : "night"; }
function helloBand(sub) {
  const k = sky(), sea = S.season !== "none" ? `<span class="season-b">${ic({ exam: "book-open-check", grad: "graduation-cap", ramadan: "moon-star" }[S.season])}${t("season.badge." + S.season)}</span>` : "";
  const deco = { morning: `<span class="sun"></span>`, day: `<span class="beam"></span><span class="sun hi"></span><span class="cloud c1"></span>`, evening: `<span class="sun low"></span>`, night: `<span class="moon"></span>${[12, 28, 46, 64, 80, 90].map((x, i) => `<i class="star" style="--x:${x}%;--y:${18 + ((i * 37) % 60)}%;--d:${i * 0.4}s"></i>`).join("")}` }[S.season === "ramadan" ? "night" : k];
  return `<section class="hello sky sky-${S.season === "ramadan" ? "night" : k}"><div class="sky-deco" aria-hidden="true">${deco}${S.season === "ramadan" ? `<span class="lantern">${ic("lamp")}</span>` : ""}<svg class="sky-path" viewBox="0 0 400 60" preserveAspectRatio="none"><path d="M0 50C90 50 110 14 200 14s120 30 200 18" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="2 8" stroke-linecap="round"/></svg></div>
    <div class="sky-t"><div class="sky-top">${sea}<button class="btn icon sm sky-btn" data-act="homecfg" aria-label="${esc(t("homecfg.title"))}">${ic("sliders-horizontal")}</button></div><h1>${t("greet." + k, { name: esc(S.name) })}</h1><p>${sub}</p></div></section>`;
}

/* private weekly activity chart */
/* shareable achievement image (drawn in the browser) */
async function shareAch(a) {
  try { await document.fonts?.ready; } catch {}
  const W = 1200, H = 630, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const x = cv.getContext("2d"), css = getComputedStyle(document.documentElement), v = (n) => css.getPropertyValue(n).trim();
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, v("--primaryHi") || "#3A5C8C"); g.addColorStop(1, v("--primaryDeep") || "#24428F");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const r = x.createRadialGradient(W * 0.85, H * 0.15, 10, W * 0.85, H * 0.15, 420); r.addColorStop(0, "rgba(255,255,255,.35)"); r.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = r; x.fillRect(0, 0, W, H);
  x.strokeStyle = "rgba(255,255,255,.45)"; x.lineWidth = 4; x.setLineDash([4, 16]); x.lineCap = "round";
  x.beginPath(); x.moveTo(60, 560); x.bezierCurveTo(360, 560, 420, 470, 640, 470); x.bezierCurveTo(860, 470, 980, 420, 1140, 420); x.stroke(); x.setLineDash([]);
  const rtl = ar(), X = rtl ? W - 80 : 80; x.direction = rtl ? "rtl" : "ltr"; x.textAlign = rtl ? "right" : "left"; x.fillStyle = "#FFFFFF";
  const font = (w, s) => `${w} ${s}px "Readex Pro", "IBM Plex Sans Arabic", Inter, sans-serif`;
  x.font = font(700, 34); x.fillText("UNYDE", X, 100);
  x.font = font(500, 30); x.globalAlpha = 0.85; x.fillText(t("comp.kinds." + a.kind), X, 190); x.globalAlpha = 1;
  x.font = font(700, 64);
  const words = L(a.title).split(/\s+/), lines = []; let line = "";
  for (const w of words) { const tst = line ? line + " " + w : w; if (x.measureText(tst).width > W - 160 && line) { lines.push(line); line = w; } else line = tst; }
  lines.push(line); lines.slice(0, 3).forEach((l, i) => x.fillText(l, X, 280 + i * 80));
  x.font = font(500, 30); x.globalAlpha = 0.9; x.fillText([L(a.org), a.year].filter(Boolean).join(" · "), X, 300 + Math.min(lines.length, 3) * 80);
  x.font = font(600, 30); x.globalAlpha = 1; x.fillText(S.name, X, 530);
  x.font = font(500, 22); x.globalAlpha = 0.8; x.fillText(t("share.self"), X, 580); x.globalAlpha = 1;
  cv.toBlob((b) => { if (!b) { toast(t("share.fail")); return; } const u = URL.createObjectURL(b), l = document.createElement("a"); l.href = u; l.download = "unyde-achievement.png"; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 1500); toast(t("share.done")); }, "image/png");
}

/* home layout settings */
const HOMEW = ["continue", "today", "stories", "tools", "lecture", "progress", "week", "word", "day", "comms"];
function homeCfgModal() {
  const order = S.home.order, row = (k, i) => `<div class="hcfg" draggable="true" data-hk="${k}"><span class="hgrip" aria-hidden="true">${ic("grip-vertical")}</span><span class="grow">${ic({ lecture: "presentation", word: "book-a", continue: "history", today: "list-checks", stories: "circle-dot", tools: "sparkle", progress: "pie-chart", week: "bar-chart-3", day: "calendar-clock", comms: "users-round" }[k])}${t("homecfg.w." + k)}</span>
      <button class="btn icon sm ghost" data-act="hmove" data-arg="${k}|-1" ${i === 0 ? "disabled" : ""} aria-label="${esc(t("homecfg.up"))}">${ic("arrow-up")}</button><button class="btn icon sm ghost" data-act="hmove" data-arg="${k}|1" ${i === order.length - 1 ? "disabled" : ""} aria-label="${esc(t("homecfg.down"))}">${ic("arrow-down")}</button>
      <span class="hsz" role="group" aria-label="${esc(t("homecfg.size"))}">${["s", "m", "l"].map((z) => `<button class="chip xs" data-act="hsize" data-arg="${k}|${z}" aria-pressed="${(S.home.size?.[k] || "m") === z}" aria-label="${esc(t("homecfg.sz." + z))}">${z.toUpperCase()}</button>`).join("")}</span>
      <input class="tog" type="checkbox" data-hshow="${k}" ${S.home.hide.includes(k) ? "" : "checked"} aria-label="${esc(t("homecfg.show", { w: t("homecfg.w." + k) }))}"></div>`;
  return `<div class="modal" data-act="closemodal"><div class="sheet md" role="dialog" aria-modal="true" aria-labelledby="hc-t" data-stop="1"><div class="sheet-h"><div class="grow"><b id="hc-t">${t("homecfg.title")}</b><small>${t("homecfg.sub")}</small></div><button class="btn icon ghost" data-act="closemodal" aria-label="${esc(t("course.close"))}">${ic("x")}</button></div>
    <div class="sheet-b plain"><p class="muted small" style="margin-bottom:8px">${t("homecfg.drag")}</p>${order.map(row).join("")}</div><div class="sheet-f end"><button class="btn" data-act="hreset">${t("homecfg.reset")}</button><button class="btn primary" data-act="closemodal">${t("homecfg.done")}</button></div></div></div>`;
}
const shown = (k) => !S.home.hide.includes(k);

/* reactions in private messages (no public counts) */
const EMO = ["👍", "❤️", "😂", "🎉", "🙏"];
let RXP = null;
function rx(key) {
  const cur = S.react[key];
  return `<span class="rx-w">${cur ? `<button class="rx" data-act="rx" data-arg="${key}|${cur}" aria-label="${esc(t("rx.remove"))}">${cur}</button>` : ""}<button class="rx-add" data-act="rxpick" data-arg="${key}" aria-label="${esc(t("rx.add"))}" aria-expanded="${RXP === key}">${ic("smile-plus")}</button>${RXP === key ? `<span class="rx-pick" role="menu">${EMO.map((e) => `<button role="menuitem" data-act="rx" data-arg="${key}|${e}">${e}</button>`).join("")}</span>` : ""}</span>`;
}

/* splash on first open of a session */
function splash() {
  let seen = false; try { seen = !!sessionStorage.getItem("unyde-splash"); sessionStorage.setItem("unyde-splash", "1"); } catch {}
  if (seen || reduced()) return;
  const el = document.createElement("div"); el.className = "splash"; el.setAttribute("aria-hidden", "true");
  el.innerHTML = `${orb()}<div class="sp-in"><span class="sp-logo build">${[0, 1, 2, 3, 4].map((i) => `<span class="lay" style="--l:${i}">${LOGO_()}</span>`).join("")}</span><b>${"UNYDE".split("").map((ch, i) => `<span style="--i:${i}">${ch}</span>`).join("")}</b><svg viewBox="0 0 240 30" class="sp-path"><path d="M4 22C60 22 70 6 120 6s70 16 116 10" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></div>`;
  document.body.appendChild(el); setTimeout(() => el.classList.add("out"), 950); setTimeout(() => el.remove(), 1500);
}

function act3(a, arg, c, x) {
  switch (a) {
    case "homecfg": MODAL = { kind: "homecfg" }; render(); return true;
    case "hmove": { const o = S.home.order, i = o.indexOf(c), j = i + +x; if (j >= 0 && j < o.length) [o[i], o[j]] = [o[j], o[i]]; save(); render(); return true; }
    case "hreset": S.home = { order: [...HOMEW], hide: [], size: {} }; save(); render(); return true;
    case "shareach": { const a2 = c === "p" ? postById(x)?.ach : S.ach[+x]; if (a2) shareAch(a2); return true; }
    case "rxpick": RXP = RXP === arg ? null : arg; render(); return true;
    case "rx": if (S.react[c] === x) delete S.react[c]; else { S.react[c] = x; haptic(); } RXP = null; save(); render(); return true;
    case "fxtest": celebrate(t("fx.test")); return true;
  }
  return false;
}

/* ── v5: usability, aesthetics, experience and value additions ─────────── */
const CCOLS = ["#63A7D4", "#3A5C8C", "#24428F", "#63A7D4", "#3A5C8C"];
const courseCol = (c) => CCOLS[hashN(c + "col") % CCOLS.length];
const AVP = [["#3A5C8C", "#24428F"], ["#63A7D4", "#24428F"], ["#24428F", "#02060A"], ["#63A7D4", "#3A5C8C"], ["#3A5C8C", "#13263B"], ["#E3F1F8", "#3A5C8C"]];
const avCols = (id) => { const [a, b] = AVP[hashN(id + "pal") % AVP.length]; return `--a1:${a};--a2:${b}`; };
const orb = (n = 12) => `<div class="orb" aria-hidden="true"><div class="orb-in">${Array.from({ length: n }, (_, i) => `<i style="--i:${i}"></i>`).join("")}</div></div>`;

/* 3D tilt for cards and a parallax hero (pointer only, skipped with reduced motion) */
const TILT = ".tool, .ccard, .bdg-c, .career, .cont, .stat, .mentor, .prog, .ev, .listing, .room-c";
let TEL = null;
document.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse" || reduced()) return;
  const h = e.target.closest(".hello.sky");
  if (h) { const r = h.getBoundingClientRect(); h.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3)); h.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3)); }
  const el = e.target.closest(TILT);
  if (TEL && TEL !== el) { TEL.classList.remove("tilting"); TEL.style.removeProperty("--rx"); TEL.style.removeProperty("--ry"); TEL = null; }
  if (!el) return;
  const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, k = Math.min(10, 2400 / Math.max(r.width, 120));
  el.classList.add("tilt", "tilting"); el.style.setProperty("--ry", ((x - 0.5) * k).toFixed(2) + "deg"); el.style.setProperty("--rx", ((0.5 - y) * k).toFixed(2) + "deg"); el.style.setProperty("--mx", (x * 100).toFixed(1) + "%"); el.style.setProperty("--my", (y * 100).toFixed(1) + "%"); TEL = el;
}, { passive: true });
document.addEventListener("pointerleave", () => { if (TEL) { TEL.classList.remove("tilting"); TEL.style.removeProperty("--rx"); TEL.style.removeProperty("--ry"); TEL = null; } }, true);

/* activity: every real action is counted by kind, for the week chart, badges and the recap */
function markDay(kind) {
  const k = dayKey(); S.act[k] = (S.act[k] || 0) + 1; if (!S.days.includes(k)) S.days.push(k);
  if (kind) { S.cnt[kind] = (S.cnt[kind] || 0) + 1; const kd = (S.kday ??= {}); (kd[k] ??= {})[kind] = (kd[k][kind] || 0) + 1; for (const d of Object.keys(kd)) if (Date.now() - new Date(d).getTime() > 60 * 864e5) delete kd[d]; }
  save(); setTimeout(newBadges, 0);
}

/* continue where you left off */
function trackLast(r) {
  if (!S.entered || S.role !== "student") return;
  const h = location.hash.slice(1);
  if (["course", "room", "cards", "path"].includes(r.v) && S.last?.h !== h) { S.last = { h, ts: Date.now() }; save(); }
}
function lastLabel(h) {
  let m = h.match(/^course-([a-z]+\d+)(?:-(\w+))?$/);
  if (m) { const c = m[1].toUpperCase(); if (!C[c] || !inPlan(c)) return null; const tab = m[2] || "ai"; return { icon: courseIcon(c), t: cname(c), s: `${c} · ${tab === "exam" ? t("exam.tab") : t("course." + tab)}` }; }
  if ((m = h.match(/^r-(\w+)$/))) { const r = roomsAll().find((x) => x.id === m[1]); return r ? { icon: "timer", t: roomTitle(r), s: t("rooms.title") } : null; }
  if (h === "cards") return { icon: "layers", t: t("nav.cards"), s: t("cards.sub") };
  if (h === "path") return { icon: "route", t: t("nav.path"), s: t("path.sub") };
  return null;
}
function continueCard() {
  if (!S.last || location.hash.slice(1) === S.last.h) return "";
  const l = lastLabel(S.last.h); if (!l) return "";
  return `<a class="card cont" href="#${S.last.h}"><span class="cont-ic">${ic(l.icon)}</span><span class="tx"><small>${t("cont.title")} · ${ago((Date.now() - S.last.ts) / 36e5)}</small><b>${esc(l.t)}</b><span class="muted small">${esc(l.s)}</span></span><span class="btn sm primary">${t("cont.go")}${ic(ar() ? "arrow-left" : "arrow-right")}</span></a>`;
}

/* today's plan: three small things, chosen once a day */
function taskFor(id) {
  if (id === "cards") { const n = cardQueue("all").queue.length; return { icon: "layers", text: t("today.cards", { n: Math.min(Math.max(n, 1), 10) }), href: "#cards" }; }
  let m = id.match(/^dl-(\w+)$/);
  if (m) { const d = D.deadlines.find((x) => x.code === m[1]); return d && { icon: "calendar-clock", text: t("today.dl", { t: L(d), n: d.inDays }), href: `#course-${lc(d.code)}-exam` }; }
  if ((m = id.match(/^ex-(\w+)-(\d+)$/))) return { icon: "list-checks", text: t("today.review", { ch: chname(m[1], +m[2]), c: m[1] }), href: `#course-${lc(m[1])}-exam` };
  if ((m = id.match(/^pr-(\w+)$/))) return { icon: "target", text: t("today.practice", { c: cname(m[1]) }), href: `#course-${lc(m[1])}-practice` };
  if (id === "room") return { icon: "timer", text: t("today.room"), href: "#rooms" };
  if ((m = id.match(/^ai-(\w+)$/))) return { icon: "sparkles", text: t("today.ask", { c: cname(m[1]) }), href: `#course-${lc(m[1])}` };
  return null;
}
function todayPlan() {
  const k = dayKey();
  if (S.todayPlan?.d !== k || !S.todayPlan.ids?.length) {
    const cs = current(), ids = [];
    if (cardQueue("all").queue.length) ids.push("cards");
    const dl = D.deadlines.filter((d) => cs.includes(d.code)).sort((a, b) => a.inDays - b.inDays)[0];
    if (dl) { ids.push("dl-" + dl.code); const ex = S.exam[dl.code]?.chs || [], i = C[dl.code].ch.findIndex((_, j) => !ex.includes(j)); if (i >= 0) ids.push(`ex-${dl.code}-${i}`); }
    const pr = cs.find((c) => D.questions[c] && (!dl || c !== dl.code)) || cs.find((c) => D.questions[c]); if (pr) ids.push("pr-" + pr);
    ids.push("room"); if (cs[0]) ids.push("ai-" + cs[0]);
    S.todayPlan = { d: k, ids: [...new Set(ids)].filter((id) => taskFor(id)).slice(0, 3), done: [] }; save();
  }
  return S.todayPlan;
}
function todayCard() {
  const p = todayPlan(), n = p.done.length, all = p.ids.length;
  return `<section class="card today"><div class="card-h"><div><h2>${t("today.title")}</h2><p class="muted small">${t("today.sub")}</p></div><span class="tdone ${n === all ? "all" : ""}">${n}/${all}</span></div>
    <ul class="tlist">${p.ids.map((id) => { const x = taskFor(id); if (!x) return ""; const d = p.done.includes(id); return `<li class="${d ? "done" : ""}"><label class="tchk"><input type="checkbox" data-today="${id}" ${d ? "checked" : ""}><span class="sr">${t("today.mark")}</span></label><span class="t-ic">${ic(x.icon)}</span><a href="${x.href}">${esc(x.text)}</a></li>`; }).join("")}</ul>
    ${n === all ? `<p class="note ok">${ic("party-popper")}<span>${t("today.done")}</span></p>` : ""}</section>`;
}

/* exam is close: a gentle prompt, never automatic */
function examSoon() {
  if (S.role !== "student") return "";
  const cs = current(), d = D.deadlines.filter((x) => cs.includes(x.code) && x.inDays <= 5 && /quiz|exam|midterm|final/i.test(x.en) && S.examDismiss[x.code] !== dayKey()).sort((a, b) => a.inDays - b.inDays)[0];
  if (!d) return "";
  return `<div class="callout exam-soon">${ic("alarm-clock")}<span><b>${t("examSoon.t", { t: L(d), n: d.inDays })}</b> ${esc(cname(d.code))}</span><a class="btn sm primary" href="#course-${lc(d.code)}-exam">${t("examSoon.go")}</a><button class="btn icon sm ghost" data-act="exdismiss" data-arg="${d.code}" aria-label="${esc(t("examSoon.hide"))}">${ic("x")}</button></div>`;
}

/* weekly goal inside "Your week" */
const activeDays7 = () => Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return S.act[dayKey(d)] ? 1 : 0; }).reduce((a, b) => a + b, 0);
function weekCard() {
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d; });
  const vals = days.map((d) => S.act[dayKey(d)] || 0), max = Math.max(...vals, 4), total = vals.reduce((a, b) => a + b, 0);
  const n = activeDays7(), g = S.goal, met = n >= g;
  return `<section class="card week"><div class="card-h"><h2>${t("week.title")}</h2><span class="trust">${ic("lock")}${t("week.private")}</span></div>
    <div class="wbars" role="img" aria-label="${esc(t("week.aria", { n: total }))}">${days.map((d, i) => `<div class="wb ${i === 6 ? "today" : ""} ${vals[i] ? "on" : ""}"><span class="wv" style="--v:${vals[i] / max}"><b>${vals[i] || ""}</b></span><small>${fmtDate(d, { weekday: "narrow" })}</small></div>`).join("")}</div>
    <p class="muted small">${total ? t("week.sum", { n: total }) : t("week.none")}</p>
    <div class="goal"><div class="goal-h"><b>${t("goal.title")}</b><div class="seg sm" role="group" aria-label="${esc(t("goal.pick"))}">${[3, 5, 7].map((x) => `<button data-act="goal" data-arg="${x}" aria-pressed="${g === x}">${t("goal.days", { n: x })}</button>`).join("")}</div></div>
      <div class="gbar" role="img" aria-label="${esc(t("goal.prog", { n, g }))}"><i style="width:${Math.min(100, (n / g) * 100)}%"></i></div>
      <small class="${met ? "ok" : "muted"}">${met ? t("goal.met") : t("goal.prog", { n, g })}</small></div></section>`;
}

/* smarter search: tolerant of spelling, spaces in codes, and Arabic typed in Latin letters */
const SK = { "ق": "q", "ء": "q", "أ": "q", "إ": "q", "ئ": "q", "ؤ": "q", "ح": "h", "ه": "h", "ة": "h", "خ": "x", "ع": "3", "غ": "g", "ث": "s", "س": "s", "ص": "s", "ت": "t", "ط": "t", "د": "d", "ض": "d", "ذ": "d", "ظ": "d", "ز": "z", "ك": "k", "ج": "j", "ش": "c", "ب": "b", "ف": "f", "ر": "r", "ل": "l", "م": "m", "ن": "n" };
function skel(s) {
  let x = norm(s).replace(/sh/g, "c").replace(/kh/g, "x").replace(/gh/g, "g").replace(/th/g, "s").replace(/dh/g, "d").replace(/ph/g, "f").replace(/ck/g, "k");
  return [...x].map((ch) => SK[ch] ?? ({ 2: "q", 7: "h", 5: "x", 9: "s", 6: "t", 8: "g", q: "q", c: "k", p: "b", v: "f", g: "j", x: "ks" }[ch] ?? (/[a-z3]/.test(ch) && !/[aeiouwy]/.test(ch) ? ch : ch === " " ? " " : ""))).join("").replace(/\s+/g, " ").trim();
}
function smatch(h, q) {
  const H = norm(h);
  if (H.includes(q)) return true;
  const q2 = q.replace(/\s+/g, ""); if (q2.length >= 3 && H.replace(/\s+/g, "").includes(q2)) return true;
  const sq = skel(q).replace(/\s+/g, ""); if (sq.length < 3) return false;
  const sh = skel(h); return sh.replace(/\s+/g, "").includes(sq) || sh.split(" ").some((w) => w.length >= sq.length && lev(w.slice(0, sq.length), sq) <= (sq.length >= 5 ? 1 : 0));
}
function lev(a, b) { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }

/* undo after actions that remove something */
const UNDOA = { delpost: "post.deleted", hide: "post.hidden", rmlist: "undo.listing", tdel: "undo.task", rate: "undo.card" };
function undoToast(msg, before) {
  document.querySelector(".toast")?.remove();
  const el = document.createElement("div"); el.className = "toast has-act"; el.setAttribute("role", "status");
  el.innerHTML = `<span>${esc(msg)}</span><button type="button" class="toast-undo">${ic("undo-2")}${esc(t("undo.btn"))}</button>`;
  el.querySelector("button").addEventListener("click", (e) => { e.stopPropagation(); S = load(JSON.parse(before)); save(); el.remove(); render(); toast(t("undo.done")); });
  document.body.appendChild(el); window.lucide?.createIcons?.(); setTimeout(() => el.remove(), 6500);
}
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]"), k = el && UNDOA[el.dataset.act]; if (!k) return;
  const before = JSON.stringify(S); setTimeout(() => { if (JSON.stringify(S) !== before) undoToast(t(k), before); }, 0);
}, true);

/* quiet hours and a daily digest */
function inQuiet(d = new Date()) {
  if (!S.quiet.on) return false;
  const m = d.getHours() * 60 + d.getMinutes(), a = toMin(S.quiet.from), b = toMin(S.quiet.to);
  return a <= b ? m >= a && m < b : m >= a || m < b;
}
function digestHTML(list) {
  const kinds = {}; for (const n of list.filter((x) => !S.read.includes(x.id))) { const k = n.conv ? "msg" : n.post ? "ans" : n.ev ? "ev" : "course"; kinds[k] = (kinds[k] || 0) + 1; }
  const parts = Object.entries(kinds).map(([k, v]) => t("digest." + k, { n: v }));
  return `<div class="digest">${ic("inbox")}<span><b>${t("digest.title")}</b>${parts.length ? parts.join(" · ") : t("digest.none")}</span></div>`;
}

/* voice input (off until turned on; the browser does the recognition) */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let REC = null;
const micBtn = (target) => (S.voice && SR ? `<button type="button" class="btn icon ghost mic ${REC?.target === target ? "on" : ""}" data-act="mic" data-arg="${target}" aria-pressed="${REC?.target === target}" aria-label="${esc(t("voice.btn"))}">${ic("mic")}</button>` : "");
function mic(target) {
  if (REC) { const same = REC.target === target; try { REC.r.stop(); } catch {} REC = null; render(); if (same) return; }
  const r = new SR(); r.lang = ar() ? "ar-JO" : "en-GB"; r.interimResults = false; r.maxAlternatives = 1;
  r.onresult = (ev) => { const said = ev.results[0][0].transcript, el = document.getElementById(target); if (!el) return; el.value = (el.value ? el.value + " " : "") + said; el.dispatchEvent(new Event("input", { bubbles: true })); el.focus(); };
  r.onerror = () => toast(t("voice.err"));
  r.onend = () => { REC = null; render(); const el = document.getElementById(target); if (el) { el.focus(); el.setSelectionRange?.(el.value.length, el.value.length); } };
  REC = { r, target }; try { r.start(); toast(t("voice.listen")); } catch { REC = null; toast(t("voice.err")); } render();
}

/* readable font, loaded only when asked */
function lazyFont(id, href) { if (document.getElementById(id)) return; const l = document.createElement("link"); l.id = id; l.rel = "stylesheet"; l.href = href; document.head.appendChild(l); }
const FONT_READ = "https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&display=swap";
const FONT_RUQAA = "https://fonts.googleapis.com/css2?family=Aref+Ruqaa:wght@700&display=swap";

/* keyboard shortcuts */
let GPEND = 0;
const KEYS = [["?", "keys.help"], ["/", "keys.search"], ["n", "keys.new"], ["g h", "keys.home"], ["g c", "keys.courses"], ["g p", "keys.plan"], ["g m", "keys.msgs"], ["g t", "keys.today"], ["f", "keys.timer"], ["Ctrl K", "keys.cmd"], ["Esc", "keys.close"]];
const keysModal = () => dialog("ky", t("keys.title"), `<dl class="keys">${KEYS.map(([k, l]) => `<div><dt>${k.split(" ").map((x) => `<kbd>${x}</kbd>`).join(" ")}</dt><dd>${t(l)}</dd></div>`).join("")}</dl>`, `<button class="btn primary" data-act="closemodal">${t("course.close")}</button>`);
document.addEventListener("keydown", (e) => {
  if (!S.entered || e.ctrlKey || e.metaKey || e.altKey || e.target.closest("input, textarea, select, [contenteditable]") || (MODAL && MODAL.kind !== "keys")) return;
  const k = e.key.toLowerCase();
  if (Date.now() - GPEND < 900) { GPEND = 0; const to = { h: homeRoute(), c: "courses", p: "plan", m: "messages", t: "home" }[k]; if (to) { e.preventDefault(); go(to); } return; }
  if (k === "g") { GPEND = Date.now(); return; }
  if (e.key === "?") { e.preventDefault(); MODAL = MODAL?.kind === "keys" ? null : { kind: "keys" }; render(); return; }
  if (k === "/") { e.preventDefault(); go("search"); setTimeout(() => document.getElementById("q")?.focus(), 60); return; }
  if (k === "f" && S.role === "student") { e.preventDefault(); if (S.pomo && S.pomo.mode !== "done") pomoAct(S.pomo.paused != null ? "resume" : "pause"); else pomoStart(25); return; }
  if (k === "n" && S.role !== "uni") { e.preventDefault(); openCompose(S.role === "prof" ? "announcement" : "post", "", ""); }
});

/* course cover art, made from the course code */
function courseArt(c) {
  const n = hashN(c + "art"), rnd = (i) => ((n >> (i % 24)) & 255) / 255;
  const arcs = Array.from({ length: 5 }, (_, i) => `<circle cx="${480 + rnd(i) * 90}" cy="${30 + rnd(i + 3) * 60}" r="${30 + i * 22}" fill="none" stroke="url(#ca-${c})" stroke-width="${1 + (i % 2)}" opacity="${0.75 - i * 0.12}"/>`).join("");
  const dots = Array.from({ length: 18 }, (_, i) => `<circle cx="${20 + i * 26}" cy="${96 - Math.sin(i / 2.4 + rnd(i)) * 18}" r="${i % 4 ? 1.6 : 3}" fill="url(#ca-${c})"/>`).join("");
  return `<svg class="c-art" viewBox="0 0 600 120" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><defs><linearGradient id="ca-${c}" x1="0" x2="1"><stop offset="0" stop-color="${courseCol(c)}"/><stop offset="1" stop-color="var(--cyan)"/></linearGradient></defs>${arcs}${dots}<path d="M0 104C140 104 170 70 300 70s190 26 300 14" fill="none" stroke="url(#ca-${c})" stroke-width="1.5" stroke-dasharray="2 9" stroke-linecap="round"/></svg>`;
}

/* ambient sound for study rooms (made in the browser, nothing is downloaded) */
let AMB = null;
function ambient(kind) {
  if (AMB) { try { AMB.nodes.forEach((n) => n.stop?.()); AMB.ctx.close(); } catch {} AMB = null; }
  if (!kind || kind === "off") { render(); return; }
  const ctx = new (window.AudioContext || window.webkitAudioContext)(), len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; if (kind === "brown") { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; } else d[i] = w; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const f = ctx.createBiquadFilter(), g = ctx.createGain(); g.gain.value = kind === "rain" ? 0.08 : kind === "waves" ? 0.12 : 0.22;
  f.type = kind === "rain" ? "highpass" : "lowpass"; f.frequency.value = kind === "rain" ? 900 : kind === "waves" ? 600 : 400;
  src.connect(f).connect(g).connect(ctx.destination); const nodes = [src];
  if (kind === "waves") { const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.12; lg.gain.value = 0.1; lfo.connect(lg).connect(g.gain); lfo.start(); nodes.push(lfo); }
  src.start(); AMB = { kind, ctx, nodes }; render();
}
const ambientRow = () => `<div class="amb"><b>${ic("headphones")}${t("amb.title")}</b><div class="seg sm" role="group" aria-label="${esc(t("amb.title"))}">${["off", "rain", "brown", "waves"].map((k) => `<button data-act="amb" data-arg="${k}" aria-pressed="${(AMB?.kind || "off") === k}">${t("amb." + k)}</button>`).join("")}</div></div>`;
addEventListener("hashchange", () => { if (AMB && !location.hash.startsWith("#r-")) ambient("off"); });

/* app icon style (inside the app and the browser tab) */
function setFavicon() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#63A7D4"/><stop offset="1" stop-color="#E3F1F8"/></linearGradient></defs><rect width="40" height="40" rx="10" fill="${S.icon === "light" ? "#FFFFFF" : "#02060A"}"/><path d="M12.5 11v9.5a7.5 7.5 0 0 0 15 0V11" fill="none" stroke="${S.icon === "mono" ? "#FFFFFF" : S.icon === "light" ? "#02060A" : "url(#g)"}" stroke-width="4.2" stroke-linecap="round"/></svg>`;
  let l = document.querySelector('link[rel="icon"]'); if (!l) { l = document.createElement("link"); l.rel = "icon"; document.head.appendChild(l); }
  l.href = "data:image/svg+xml," + encodeURIComponent(svg);
}

/* private badges */
const BADGES = [
  ["tutor1", "sparkles", () => S.cnt.tutor >= 1], ["tutor10", "message-circle-question", () => S.cnt.tutor >= 10],
  ["cards10", "layers", () => S.cnt.cards >= 10], ["cards100", "library", () => S.cnt.cards >= 100],
  ["practice20", "target", () => S.cnt.practice >= 20], ["room1", "timer", () => S.cnt.room >= 1], ["room10", "hourglass", () => S.cnt.room >= 10],
  ["exam", "list-checks", () => Object.entries(S.exam).some(([c, e]) => C[c] && e.chs.length === C[c].ch.length)],
  ["post1", "message-square-heart", () => S.cnt.post >= 1], ["streak3", "flame", () => streak() >= 3], ["streak7", "flame-kindling", () => streak() >= 7],
  ["half", "milestone", () => { const s = stats(); return s.doneCr >= s.total / 2; }], ["goal", "flag", () => Object.keys(S.goalMet).length > 0], ["today", "check-check", () => S.cnt.today >= 1]
];
function newBadges(silent) {
  if (S.role !== "student" || !S.entered) return;
  const got = BADGES.filter(([id, , ok]) => !S.badges[id] && ok()); if (!got.length) return;
  for (const [id] of got) S.badges[id] = Date.now(); save();
  if (!silent) celebrate(t("badge.unlocked", { b: t("badge.n." + got[0][0]) }), true);
}
function badgeArt(icon, on) { return `<span class="bdg ${on ? "on" : ""}"><svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="bg-${icon}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--primary)"/><stop offset="1" stop-color="var(--cyan)"/></linearGradient></defs><path d="M50 4l40 23v46L50 96 10 73V27z" fill="${on ? "url(#bg-" + icon + ")" : "none"}" stroke="${on ? "url(#bg-" + icon + ")" : "var(--line)"}" stroke-width="3" ${on ? "" : 'stroke-dasharray="6 6"'}/></svg>${ic(icon)}</span>`; }
function badgesView() {
  const n = Object.keys(S.badges).length;
  return `<div class="page-h"><div><h1>${t("badge.title")}</h1><p>${t("badge.sub", { n, all: BADGES.length })}</p></div>${trust("self", t("week.private"))}</div>
    <div class="badges">${BADGES.map(([id, icon]) => { const on = !!S.badges[id]; return `<div class="card bdg-c ${on ? "on" : ""}">${badgeArt(icon, on)}<b>${t("badge.n." + id)}</b><small>${on ? t("badge.on", { d: fmtDate(new Date(S.badges[id])) }) : t("badge.h." + id)}</small>${on ? `<span class="stars" aria-hidden="true">${ic("star")}</span>` : ""}</div>`; }).join("")}</div>
    <p class="note" style="margin-top:16px">${ic("lock")}<span>${t("badge.note")}</span></p>`;
}

/* semester recap: a short private story */
let RECAP = 0;
function recapData() {
  const ds = doneSet(), courseN = {};
  for (const [k, v] of Object.entries(S.askN)) { const c = k.split("~")[0]; courseN[c] = (courseN[c] || 0) + v; }
  const top = Object.entries(courseN).sort((a, b) => b[1] - a[1])[0]?.[0];
  return { days: S.days.length, tutor: S.cnt.tutor || 0, cards: S.cnt.cards || 0, practice: S.cnt.practice || 0, mins: (S.cnt.room || 0) * 25, top, badges: Object.keys(S.badges).length, done: spec().courses.filter((c) => ds.has(c)).length, all: spec().courses.length };
}
function recapView() {
  const d = recapData(), slides = [
    ["sparkles", t("recap.s1t", { name: esc(S.name.split(" ")[0]) }), t("recap.s1b")],
    ["calendar-check", t("recap.days", { n: d.days }), d.days ? t("recap.daysB") : t("recap.zero")],
    ["brain", t("recap.learn", { a: d.tutor, b: d.cards, c: d.practice }), t("recap.learnB")],
    ["timer", t("recap.mins", { n: d.mins }), d.top ? t("recap.top", { c: esc(cname(d.top)) }) : t("recap.noTop")],
    ["award", t("recap.badges", { n: d.badges }), t("recap.plan", { n: d.done, all: d.all })]
  ], i = Math.min(RECAP, slides.length - 1), [icon, h, b] = slides[i];
  return `<div class="recap"><div class="rc-bars">${slides.map((_, j) => `<i class="${j <= i ? "on" : ""}"></i>`).join("")}</div>
    <div class="rc-slide" aria-live="polite"><span class="rc-ic">${ic(icon)}</span><h1>${h}</h1><p>${b}</p></div>
    <div class="rc-nav"><button class="btn" data-act="recap" data-arg="-1" ${i === 0 ? "disabled" : ""}>${ic(ar() ? "arrow-right" : "arrow-left")}${t("recap.prev")}</button>${i < slides.length - 1 ? `<button class="btn primary" data-act="recap" data-arg="1">${t("recap.next")}${ic(ar() ? "arrow-left" : "arrow-right")}</button>` : `<button class="btn primary" data-act="recapimg">${ic("image-down")}${t("recap.save")}</button>`}</div>
    <p class="note">${ic("lock")}<span>${t("recap.note")}</span></p></div>`;
}
async function recapImage() {
  try { await document.fonts?.ready; } catch {}
  const d = recapData(), W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const x = cv.getContext("2d");
  x.fillStyle = "#02060A"; x.fillRect(0, 0, W, H);
  const r = x.createRadialGradient(W * 0.8, 0, 10, W * 0.8, 0, 900); r.addColorStop(0, "rgba(99,167,212,.28)"); r.addColorStop(1, "rgba(99,167,212,0)"); x.fillStyle = r; x.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(80, 0, W - 80, 0); g.addColorStop(0, "#E3F1F8"); g.addColorStop(1, "#63A7D4");
  const rtl = ar(), X = rtl ? W - 90 : 90; x.direction = rtl ? "rtl" : "ltr"; x.textAlign = rtl ? "right" : "left";
  const font = (w, s) => `${w} ${s}px Jost, "Readex Pro", "IBM Plex Sans Arabic", sans-serif`;
  x.fillStyle = "#FFFFFF"; x.font = font(300, 40); x.textAlign = "center"; x.direction = "ltr"; x.fillText("U N Y D E", W / 2, 130); x.direction = rtl ? "rtl" : "ltr"; x.textAlign = rtl ? "right" : "left";
  x.fillStyle = g; x.fillRect(90, 180, W - 180, 4);
  x.fillStyle = "#FFFFFF"; x.font = font(500, 64); x.fillText(t("recap.imgT"), X, 300);
  const rows = [[d.days, t("recap.kDays")], [d.tutor, t("recap.kTutor")], [d.cards, t("recap.kCards")], [d.practice, t("recap.kPractice")], [d.mins, t("recap.kMins")], [d.badges, t("recap.kBadges")]];
  rows.forEach(([v, l], i) => { const y = 440 + i * 130; x.fillStyle = g; x.font = font(600, 84); x.fillText(String(v), X, y); x.fillStyle = "#63A7D4"; x.font = font(400, 34); x.fillText(l, rtl ? X - 220 : X + 220, y - 10); });
  x.fillStyle = "#63A7D4"; x.font = font(400, 28); x.fillText(t("recap.imgFoot"), X, H - 90);
  cv.toBlob((b) => { if (!b) { toast(t("share.fail")); return; } const u = URL.createObjectURL(b), l = document.createElement("a"); l.href = u; l.download = "unyde-semester.png"; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 1500); toast(t("share.done")); }, "image/png");
}

/* "this helped me" on answers to your own question (no public count) */
const helpedBtn = (p, cm) => (p.type === "question" && p.by === myId() && cm.by !== myId() ? `<button class="link ${S.helped[cm.id] ? "on" : ""}" data-act="helped" data-arg="${cm.id}" aria-pressed="${!!S.helped[cm.id]}">${ic("heart-handshake")}${S.helped[cm.id] ? t("helped.on") : t("helped.btn")}</button>` : "");
const helpedTag = (cm) => (S.helped[cm.id] ? `<span class="tag ok soft">${ic("heart-handshake")}${t("helped.tag")}</span>` : "");

/* similar questions while you type one */
function tokens(s) { return new Set(norm(s).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 3)); }
function similarQs(text) {
  const a = tokens(text); if (a.size < 2) return [];
  return allPosts().filter((p) => p.type === "question" && visible(p) && !S.hidden.includes(p.id)).map((p) => { const b = tokens(ptext(p)); let n = 0; for (const w of a) if (b.has(w)) n++; return [p, n / Math.min(a.size, b.size || 1)]; }).filter(([, s]) => s >= 0.34).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([p]) => p);
}
function dupsHTML() {
  if (!COMP || COMP.type !== "question") return "";
  const list = similarQs(COMP.text || ""); if (!list.length) return "";
  return `<div class="dups"><b>${ic("copy-check")}${t("dup.title")}</b>${list.map((p) => `<button type="button" class="dup" data-act="dupgo" data-arg="${p.id}"><span>${esc(ptext(p).slice(0, 110))}</span><small>${commentsOf(p).length ? t("dup.answers", { n: commentsOf(p).length }) : t("dup.none")}${acceptedOf(p) ? " · " + t("post.accepted") : ""}</small></button>`).join("")}<small class="muted">${t("dup.hint")}</small></div>`;
}

/* mentors: older students and graduates, both sides opt in */
const MENTORS = ["m1", "m2", "a1", "a2"];
function mentorsView() {
  const on = S.mentor.want || S.mentor.give;
  const intro = `<div class="page-h"><div><h1>${t("mentor.title")}</h1><p>${t("mentor.sub")}</p></div></div>
    <section class="card"><div class="switch"><label for="mt-want">${t("mentor.want")}</label><input class="tog" type="checkbox" id="mt-want" data-mentor="want" ${S.mentor.want ? "checked" : ""}></div>
      <div class="switch"><label for="mt-give">${t("mentor.give")}${S.year < 2 ? ` <small class="muted">${t("mentor.giveYear")}</small>` : ""}</label><input class="tog" type="checkbox" id="mt-give" data-mentor="give" ${S.mentor.give ? "checked" : ""} ${S.year < 2 ? "disabled" : ""}></div>
      <p class="note">${ic("shield-check")}<span>${t("mentor.privacy")}</span></p></section>`;
  if (!on) return intro + `<div class="card empty" style="margin-top:16px">${illo("chat")}<p>${t("mentor.off")}</p></div>`;
  const cs = current();
  const list = MENTORS.filter((id) => D.people[id]?.spec === S.spec).map((id) => {
    const p = D.people[id], help = (p.helps || []).filter((c) => inPlan(c)).slice(0, 3), sent = S.mreq[id];
    return `<div class="card mentor">${av(id)}<div class="grow"><b>${esc(pname(id))}</b> ${p.alum ? `<span class="badge b-plain">${ic("graduation-cap")}${t("mentor.alum", { y: p.grad })}</span>` : `<span class="badge b-plain">${t("yearOrdinal")[p.year - 1]}</span>`}
      <p class="muted small">${esc(L(p.title))}</p>${help.length ? `<p class="small">${t("mentor.helps")} ${help.map((c) => `<span class="tag code ltr ${cs.includes(c) ? "hot" : ""}">${c}</span>`).join(" ")}</p>` : ""}</div>
      ${S.mentor.want ? `<button class="btn sm ${sent ? "" : "primary"}" data-act="mreq" data-arg="${id}" ${sent ? "disabled" : ""}>${ic(sent ? "check" : "hand-helping")}${sent ? t("mentor.sent") : t("mentor.ask")}</button>` : ""}</div>`;
  }).join("");
  return intro + `<h2 class="mb" style="margin-top:20px">${t("mentor.list")}</h2>${trust("demo")}<div class="list mentors" style="margin-top:10px">${list}</div>
    ${S.mentor.give ? `<p class="note" style="margin-top:12px">${ic("info")}<span>${t("mentor.giveNote")}</span></p>` : ""}`;
}

/* tips from previous students, about the course only, checked before they show */
let TIPERR = null;
const PROFRE = /دكتور|الدكتور|دكتوره|د\.\s|أستاذ|الأستاذ|استاذ|المدرس|المحاضر|\bdr\.?\b|doctor|professor|\bprof\b|instructor|lecturer|teacher/i;
function tipsBlock(c) {
  const tips = [...S.tips.filter((x) => x.c === c), ...(D.tips || []).filter((x) => x.c === c)];
  return `<section class="card tips"><div class="card-h"><h2>${t("tips.title")}</h2>${trust("student")}</div><p class="muted small" style="margin:-4px 0 12px">${t("tips.sub")}</p>
    ${tips.length ? `<ul class="tip-l">${tips.map((x) => `<li>${ic("lightbulb")}<span>${esc(x.text ?? L(x))}${x.pending ? ` <span class="badge b-open">${t("tips.pending")}</span>` : ""}</span></li>`).join("")}</ul>` : `<p class="muted">${t("tips.none")}</p>`}
    ${S.role === "student" && doneSet().has(c) ? `<form class="tip-f" data-form="tip" data-arg="${c}"><label class="sr" for="tip-in">${t("tips.ph")}</label><input class="input" id="tip-in" name="tip" maxlength="200" placeholder="${esc(t("tips.ph"))}"><button class="btn" type="submit">${ic("send-horizontal")}${t("tips.add")}</button></form>${TIPERR === c ? `<p class="ferr" role="alert">${ic("alert-circle")}${t("tips.profErr")}</p>` : ""}` : ""}
    <p class="note">${ic("shield-check")}<span>${t("tips.rule")}</span></p></section>`;
}

/* skills and career directions, suggested from course names */
const SKILLS = { data: ["F102", "F103", "F104", "HM302", "BA204", "BA302", "U103"], guest: ["HM201", "HM202", "HM203", "HM204", "BA301"], mkt: ["HM301", "BA202", "HM304", "F105"], people: ["F101", "HM303", "BA201", "BA203", "HM401", "BA401"], law: ["HM305", "HM205", "BA303"], comms: ["U101", "U102", "F105"], proj: ["HM403", "BA304", "BA403", "HM304", "HM402"] };
const CAREERS = { hm: { front: ["guest", "comms", "people"], revenue: ["data", "mkt"], fnb: ["guest", "law", "people"], events: ["proj", "mkt", "comms"], hr: ["people", "law", "comms"] }, ba: { ops: ["data", "guest"], mkt: ["mkt", "comms"], hrs: ["people", "law"], startup: ["proj", "mkt", "data"], fin: ["data", "law"] } };
function skillPct(k) { const ds = doneSet(), list = SKILLS[k].filter(inPlan); return list.length ? Math.round((list.filter((c) => ds.has(c)).length / list.length) * 100) : null; }
function skillsView() {
  const ks = Object.keys(SKILLS).filter((k) => skillPct(k) != null), car = CAREERS[S.spec] || {};
  return `<div class="page-h"><div><h1>${t("skills.title")}</h1><p>${t("skills.sub")}</p></div>${trust("demo", t("skills.suggest"))}</div>
    <div class="grid g-dash"><section class="card"><h2 class="mb">${t("skills.mine")}</h2>${ks.map((k) => { const p = skillPct(k); return `<div class="sk"><div class="sk-h"><b>${t("skills.k." + k)}</b><span class="muted small">${p}%</span></div><div class="gbar"><i style="width:${p}%"></i></div><small class="muted">${SKILLS[k].filter(inPlan).map((c) => `<span class="ltr ${doneSet().has(c) ? "done" : ""}">${c}</span>`).join(" · ")}</small></div>`; }).join("")}</section>
      <section class="card"><h2 class="mb">${t("skills.careers")}</h2><div class="careers">${Object.entries(car).map(([id, need]) => { const fit = Math.round(need.reduce((a, k) => a + (skillPct(k) || 0), 0) / need.length); return `<div class="career">${ring(fit, 52, 5, "var(--cyan)", "var(--surface3)")}<div><b>${t("skills.c." + id)}</b><small class="muted">${need.map((k) => t("skills.k." + k)).join(" · ")}</small></div><span class="fit">${fit}%</span></div>`; }).join("")}</div>
        <p class="note">${ic("info")}<span>${t("skills.note")}</span></p></section></div>`;
}

/* trust centre */
function trustView() {
  const rows = ["students", "profs", "uni", "ai"].map((k) => `<tr><th scope="row">${t("trustc.w." + k)}</th><td>${t("trustc.s." + k)}</td></tr>`).join("");
  return `<div class="page-h"><div><h1>${t("trustc.title")}</h1><p>${t("trustc.sub")}</p></div></div>
    <div class="grid g-dash"><section class="card"><h2 class="mb">${ic("hard-drive")} ${t("trustc.keepT")}</h2><p>${t("trustc.keep")}</p>
      <h2 class="mb" style="margin-top:22px">${ic("ban")} ${t("trustc.neverT")}</h2><ul class="never">${t("trustc.never").map((x) => `<li>${ic("x")}<span>${x}</span></li>`).join("")}</ul></section>
      <section class="card"><h2 class="mb">${ic("eye")} ${t("trustc.whoT")}</h2><table class="who-t"><tbody>${rows}</tbody></table>
        <h2 class="mb" style="margin-top:22px">${ic("sliders-horizontal")} ${t("trustc.ctrlT")}</h2><div class="row-btns"><a class="btn" href="#privacy">${ic("shield-check")}${t("nav.privacy")}</a><button class="btn" data-act="export">${ic("download")}${t("priv.export")}</button><button class="btn" data-act="reset">${ic("trash-2")}${t("trustc.delete")}</button></div></section></div>
    <p class="note" style="margin-top:16px">${ic("flask-conical")}<span>${t("trustc.demo")}</span></p>`;
}

/* saved for offline reading */
function offlineView() {
  const list = S.offline.filter(inPlan);
  return `<div class="page-h"><div><h1>${t("off.title")}</h1><p>${t("off.sub")}</p></div><span class="badge ${navigator.onLine ? "b-plain" : "b-open"}">${ic(navigator.onLine ? "wifi" : "wifi-off")}${navigator.onLine ? t("off.online") : t("off.offline")}</span></div>
    ${list.length ? `<div class="list">${list.map((c) => `<div class="card off-c"><div class="card-h"><h2>${esc(cname(c))} <span class="tag code ltr">${c}</span></h2><button class="btn sm ghost" data-act="offline" data-arg="${c}">${ic("trash-2")}${t("off.remove")}</button></div><ol class="chlist">${C[c].ch.map((_, i) => `<li><span class="n">${i + 1}</span>${esc(chname(c, i))}</li>`).join("")}</ol><a class="btn sm" href="#course-${lc(c)}-materials">${ic("folder-open")}${t("off.open")}</a></div>`).join("")}</div>`
      : `<div class="card empty">${illo("empty")}<p>${t("off.none")}</p><a class="btn" href="#courses">${ic("book-open")}${t("nav.courses")}</a></div>`}
    <p class="note" style="margin-top:16px">${ic("info")}<span>${t("off.note")}</span></p>`;
}

/* bigger celebration text for real milestones */
function flourish(msg) {
  if (reduced() || !msg) return;
  if (ar()) lazyFont("f-ruqaa", FONT_RUQAA);
  const el = document.createElement("div"); el.className = "flourish"; el.setAttribute("aria-hidden", "true"); el.innerHTML = `<b>${esc(msg)}</b>`;
  document.body.appendChild(el); setTimeout(() => el.remove(), 2600);
}

function act5(a, arg, c, x) {
  switch (a) {
    case "exdismiss": S.examDismiss[arg] = dayKey(); save(); render(); return true;
    case "goal": S.goal = +arg; save(); render(); checkGoal(); return true;
    case "mic": mic(arg); return true;
    case "amb": ambient(arg); return true;
    case "keys": MODAL = { kind: "keys" }; render(); return true;
    case "recap": RECAP = Math.max(0, RECAP + +arg); render(); return true;
    case "recapimg": recapImage(); return true;
    case "helped": S.helped[arg] = !S.helped[arg]; save(); render(); if (S.helped[arg]) toast(t("helped.toast")); return true;
    case "dupgo": { const p = postById(arg); MODAL = null; COMP = null; OPEN.add(arg); go("c-" + p.comm); setTimeout(() => document.getElementById("post-" + arg)?.scrollIntoView({ block: "center" }), 80); return true; }
    case "mreq": S.mreq[arg] = Date.now(); save(); render(); toast(t("mentor.sentT")); return true;
    case "offline": S.offline = S.offline.includes(arg) ? S.offline.filter((q) => q !== arg) : [...S.offline, arg]; save(); render(); toast(S.offline.includes(arg) ? t("off.saved") : t("off.removed")); return true;
  }
  return false;
}
function checkGoal() {
  const wk = dayKey(new Date(Date.now() - new Date().getDay() * 864e5));
  if (activeDays7() >= S.goal && !S.goalMet[wk]) { S.goalMet[wk] = true; save(); celebrate(t("goal.met")); newBadges(); }
}
function change5(el) {
  if (el.dataset.today) {
    const id = el.dataset.today, p = todayPlan(); p.done = el.checked ? [...new Set([...p.done, id])] : p.done.filter((q) => q !== id); save(); render(); if (el.checked) sound("tick");
    if (el.checked && p.done.length === p.ids.length) { markDay("today"); celebrate(t("today.done")); }
    return true;
  }
  if (el.dataset.mentor) { S.mentor[el.dataset.mentor] = el.checked; save(); render(); return true; }
  if (el.dataset.quiet) { const k = el.dataset.quiet; S.quiet[k] = el.type === "checkbox" ? el.checked : el.value; save(); render(); return true; }
  const k = el.dataset.set;
  if (k === "digest" || k === "voice" || k === "readable") { S[k] = el.checked; save(); render(); if (k === "voice" && el.checked) toast(t("voice.on")); return true; }
  if (k === "icon") { S.icon = el.value; save(); render(); return true; }
  return false;
}

/* skills on the CV, suggested from completed courses */
function cvSkills() {
  const ks = Object.keys(SKILLS).filter((k) => (skillPct(k) || 0) > 0);
  return ks.length ? `<section><h2>${t("skills.cv")}</h2><p class="cv-courses">${ks.map((k) => t("skills.k." + k)).join(" · ")}</p><p class="muted small">${t("skills.cvNote")}</p></section>` : "";
}

/* settings: ease of use */
function easeCard() {
  const sw = (id, k, label, extra = "") => `<div class="switch"><label for="${id}">${label}</label><input class="tog" type="checkbox" id="${id}" data-set="${k}" ${S[k] ? "checked" : ""} ${extra}></div>`;
  return `<section class="card"><h2>${t("ease.title")}</h2>
    ${sw("st-digest", "digest", t("ease.digest"))}
    <div class="switch"><label for="st-quiet">${t("ease.quiet")}</label><input class="tog" type="checkbox" id="st-quiet" data-quiet="on" ${S.quiet.on ? "checked" : ""}></div>
    ${S.quiet.on ? `<div class="form" style="margin:4px 0 8px"><label for="q-from">${t("ease.from")}<input class="input ltr" type="time" id="q-from" data-quiet="from" value="${S.quiet.from}"></label><label for="q-to">${t("ease.to")}<input class="input ltr" type="time" id="q-to" data-quiet="to" value="${S.quiet.to}"></label></div>` : ""}
    <p class="note">${ic("info")}<span>${t("ease.notifNote")}</span></p>
    ${sw("st-voice", "voice", t("ease.voice"), SR ? "" : "disabled")}
    <p class="note">${ic(SR ? "shield-alert" : "info")}<span>${SR ? t("ease.voiceNote") : t("ease.voiceNo")}</span></p>
    ${sw("st-readable", "readable", t("ease.readable"))}
    <h3 class="sub-h">${t("ease.icon")}</h3><div class="radios">${["grad", "mono", "light"].map((v) => radio("icon", v, t("ease.icons." + v), S.icon, 'data-set="icon"')).join("")}</div>
    <p class="note" style="margin-top:8px">${ic("info")}<span>${t("ease.iconNote")}</span></p>
    <div class="row-btns" style="margin-top:14px"><button class="btn" data-act="keys">${ic("keyboard")}${t("keys.title")}</button><a class="btn" href="#trust">${ic("badge-check")}${t("nav.trust")}</a></div></section>`;
}

/* ── v6: smoother page flow, study tools, creative and design additions ── */

/* page flow: only the page content moves. The sidebar, top bar and bottom bar stay still,
   and the active menu item glides to its new place. Direction follows the navigation. */
let VTING = false;
const SCROLL = {};
let NAVSTACK = (() => { try { return JSON.parse(sessionStorage.getItem("unyde-stack")) || []; } catch { return []; } })();
const CTABS = ["ai", "community", "materials", "practice", "exam", "about"];
function navDir(from, to) {
  from = (from || "").replace(/^#/, ""); to = (to || "").replace(/^#/, "");
  const top = navItems().map(([k]) => k).concat(["more"]), cm = (h) => h.match(/^course-([a-z]+\d+)(?:-(\w+))?$/);
  let out;
  const a = cm(from), b = cm(to);
  if (a && b && a[1] === b[1]) out = { t: "tab", d: Math.sign(CTABS.indexOf(b[2] || "ai") - CTABS.indexOf(a[2] || "ai")) || 1 };
  else if (NAVSTACK.length > 1 && NAVSTACK[NAVSTACK.length - 2] === to) { NAVSTACK.pop(); out = { t: "back", d: -1 }; }
  else if (top.includes(from) && top.includes(to)) { NAVSTACK = [to]; out = { t: "tab", d: Math.sign(top.indexOf(to) - top.indexOf(from)) || 1 }; }
  else { NAVSTACK.push(to); NAVSTACK = NAVSTACK.slice(-30); out = { t: "fwd", d: 1 }; }
  if (out.t === "tab" && a && b) { NAVSTACK[NAVSTACK.length - 1] = to; }
  try { sessionStorage.setItem("unyde-stack", JSON.stringify(NAVSTACK)); } catch {}
  return out;
}
function flowTo(fn, kind) {
  if (!document.startViewTransition || reduced() || !S.entered) { fn(); return; }
  const root = document.documentElement;
  root.dataset.nav = kind?.t || "fwd"; root.style.setProperty("--nd", (kind?.d || 1) * (ar() ? -1 : 1));
  VTING = true;
  try {
    const tr = document.startViewTransition(() => { fn(); });
    tr.finished.finally(() => { VTING = false; delete root.dataset.nav; });
  } catch { VTING = false; fn(); }
}

/* swipe between the bottom bar tabs on a phone */
let SWP = null;
const hScroll = (el) => { for (let n = el; n && n !== document.body; n = n.parentElement) { const s = getComputedStyle(n); if (/(auto|scroll)/.test(s.overflowX) && n.scrollWidth > n.clientWidth + 2) return true; } return false; };
document.addEventListener("touchstart", (e) => {
  SWP = null;
  if (!S.entered || !S.swipe || MODAL || DRAWER || e.touches.length !== 1) return;
  const x0 = e.touches[0].clientX;
  // posts keep their own swipe to save, and the screen edges keep swipe back
  if (e.target.closest("input, textarea, select, [data-noswipe], .pomo, .sheet, #vp, .post, [data-lp]") || hScroll(e.target) || x0 < 22 || x0 > innerWidth - 22) return;
  SWP = { x: e.touches[0].clientX, y: e.touches[0].clientY, ts: Date.now() };
}, { passive: true });
document.addEventListener("touchend", (e) => {
  if (!SWP) return;
  const p = e.changedTouches[0], dx = p.clientX - SWP.x, dy = p.clientY - SWP.y, dt = Date.now() - SWP.ts; SWP = null;
  const bar = document.querySelector(".bottom");
  if (Math.abs(dx) < 70 || Math.abs(dy) > 50 || dt > 650 || !bar || getComputedStyle(bar).display === "none") return;
  const tabs = [...bar.querySelectorAll("a[href]")], i = tabs.findIndex((a) => a.hasAttribute("aria-current"));
  if (i < 0) return;
  const next = tabs[i + ((ar() ? dx > 0 : dx < 0) ? 1 : -1)];
  if (next) { haptic(8); location.hash = next.getAttribute("href").slice(1); }
}, { passive: true });

/* time of day tint and a colour for each major */
const tod = () => { const h = new Date().getHours(); return h >= 5 && h < 8 ? "dawn" : h >= 8 && h < 17 ? "day" : h >= 17 && h < 20 ? "dusk" : "night"; };

/* a friendly 3D cube for empty states */
const MOOD = { empty: "look", done: "happy", calm: "sleep", chat: "wave", path: "flag" };
function mascot(kind) {
  const m = MOOD[kind] || "look";
  return `<div class="masc m-${m}" aria-hidden="true"><div class="m-cube"><i class="f fr"><span class="eyes"><b></b><b></b></span><span class="mouth"></span></i><i class="f bk"></i><i class="f tp"></i><i class="f bt"></i><i class="f lf"></i><i class="f rt"></i></div>${m === "sleep" ? '<span class="zz">z<span>z</span></span>' : ""}${m === "wave" ? '<span class="hand"></span>' : ""}${m === "flag" ? '<span class="flag"></span>' : ""}<span class="m-sh"></span></div>`;
}
function mascotize() { document.querySelectorAll(".card.empty > svg.illo[data-k]").forEach((s) => { s.outerHTML = mascot(s.dataset.k); }); }

/* a slowly turning 3D cube on each course page */
function shape3d(c) {
  const [p, n] = [c.replace(/\d+/, ""), c.replace(/^[A-Z]+/, "")];
  const faces = [p, n, "✦", p, n, "◆"];
  return `<div class="shape3d" style="--cc:${courseCol(c)};--sp:${14 + (hashN(c) % 9)}s" aria-hidden="true"><div class="s3">${["fr", "bk", "tp", "bt", "lf", "rt"].map((f, i) => `<i class="f ${f}">${faces[i]}</i>`).join("")}</div></div>`;
}

/* avatar frames, unlocked by badges only (never bought) */
const FRAMES = [["none", null], ["tide", "tutor1"], ["orbit", "cards10"], ["aurora", "room1"], ["focus", "pomo1"], ["lexicon", "word5"], ["halo", "streak7"]];
const frameOn = (f) => { const x = FRAMES.find(([k]) => k === f); return !!x && (!x[1] || !!S.badges[x[1]]); };
function framesField() {
  return `<fieldset class="full frames"><legend>${t("frame.title")}</legend>${FRAMES.map(([k, b]) => { const ok = frameOn(k); return `<label class="frp ${ok ? "" : "locked"}" for="fr-${k}"><input type="radio" id="fr-${k}" name="frame" value="${k}" data-set="frame" ${S.frame === k ? "checked" : ""} ${ok ? "" : "disabled"}><span class="av md fr-${k}" style="${avCols(myId())}">${esc(initials(pname(myId())))}</span><small>${t("frame.n." + k)}</small>${ok ? "" : `<small class="muted">${ic("lock")}${t("badge.n." + b)}</small>`}</label>`; }).join("")}</fieldset><p class="note">${ic("info")}<span>${t("frame.note")}</span></p>`;
}

/* floating focus timer (Pomodoro). It lives outside the page, so it keeps running between pages. */
function pomoStart(min = 25, mode = "focus", silent = false) {
  S.pomo = { mode, len: min, end: Date.now() + min * 6e4, silent }; S.pomoMin = false; save(); pomoTick();
  toast(mode === "focus" ? t("pomo.started", { n: min }) : t("pomo.breakOn", { n: min }));
}
function pomoLeft() { const p = S.pomo; return !p ? 0 : p.paused != null ? p.paused : Math.max(0, p.end - Date.now()); }
function pomoHTML() {
  const p = S.pomo, left = pomoLeft(), mm = String(Math.floor(left / 6e4)).padStart(2, "0"), ss = String(Math.floor((left % 6e4) / 1e3)).padStart(2, "0");
  if (p.mode === "done") return `<div class="pomo-in"><span class="pomo-ic">${ic("party-popper")}</span><div class="grow"><b>${t(p.next === "break" ? "pomo.doneFocus" : "pomo.doneBreak")}</b><small>${t("pomo.private")}</small></div>
    <button class="btn sm primary" data-act="pomo" data-arg="${p.next === "break" ? "break" : "start"}">${p.next === "break" ? t("pomo.takeBreak") : t("pomo.again")}</button><button class="btn icon sm ghost" data-act="pomo" data-arg="stop" aria-label="${esc(t("pomo.close"))}">${ic("x")}</button></div>`;
  const pct = 100 - Math.round((left / (p.len * 6e4)) * 100);
  if (S.pomoMin) return `<button class="pomo-pill" data-act="pomo" data-arg="max" aria-label="${esc(t("pomo.open"))}" style="--p:${pct}"><span class="pr"></span><b class="ltr">${mm}:${ss}</b></button>`;
  return `<div class="pomo-in"><span class="pomo-ring" style="--p:${pct}"><b class="ltr">${mm}:${ss}</b></span><div class="grow"><b>${t(p.mode === "focus" ? "pomo.focus" : "pomo.break")}</b><small>${p.silent ? t("silent.with") : t("pomo.keep")}</small></div>
    <button class="btn icon sm ghost" data-act="pomo" data-arg="${p.paused != null ? "resume" : "pause"}" aria-label="${esc(t(p.paused != null ? "pomo.resume" : "pomo.pause"))}">${ic(p.paused != null ? "play" : "pause")}</button>
    <button class="btn icon sm ghost" data-act="pomo" data-arg="plus" aria-label="${esc(t("pomo.plus"))}">${ic("plus")}</button>
    <button class="btn icon sm ghost" data-act="pomo" data-arg="min" aria-label="${esc(t("pomo.min"))}">${ic("minimize-2")}</button>
    <button class="btn icon sm ghost" data-act="pomo" data-arg="stop" aria-label="${esc(t("pomo.stop"))}">${ic("square")}</button></div>`;
}
let POMOK = "";
function pomoTick() {
  let el = document.getElementById("pomo");
  if (!S.entered || !S.pomo || S.role !== "student") { if (el) el.remove(); POMOK = ""; return; }
  const p = S.pomo;
  if (p.mode !== "done" && p.paused == null && Date.now() >= p.end) {
    const wasFocus = p.mode === "focus";
    if (wasFocus) markDay("pomo");
    S.pomo = { mode: "done", next: wasFocus ? "break" : "focus", silent: p.silent }; save();
    sound("bell"); haptic(40); if (wasFocus) celebrate(t("pomo.doneFocus"));
  }
  if (!el) { el = document.createElement("div"); el.id = "pomo"; el.setAttribute("role", "timer"); el.setAttribute("aria-label", t("pomo.title")); document.body.appendChild(el); }
  el.className = `pomo ${S.pomoMin ? "min" : ""} ${S.pomo.mode}`;
  const html = pomoHTML(); if (html !== POMOK) { el.innerHTML = html; POMOK = html; window.lucide?.createIcons?.({ root: el }); }
}
setInterval(pomoTick, 1000);
function pomoAct(arg) {
  const p = S.pomo;
  if (arg === "start") pomoStart(25, "focus", !!p?.silent);
  else if (arg === "break") pomoStart(5, "break", !!p?.silent);
  else if (!p) return;
  else if (arg === "pause") { p.paused = Math.max(0, p.end - Date.now()); }
  else if (arg === "resume") { p.end = Date.now() + p.paused; delete p.paused; }
  else if (arg === "plus") { if (p.paused != null) p.paused += 5 * 6e4; else p.end += 5 * 6e4; p.len += 5; }
  else if (arg === "min") S.pomoMin = true;
  else if (arg === "max") S.pomoMin = false;
  else if (arg === "stop") S.pomo = null;
  save(); POMOK = ""; pomoTick();
}

/* what if: summer semesters on the graduation path */
const TERMS = ["spring", "summer", "fall"];
function termList(n, summer) {
  const now = new Date(); let y = now.getFullYear(), i = now.getMonth() >= 9 ? 0 : now.getMonth() >= 5 ? 2 : now.getMonth() >= 1 ? 1 : 0;
  if (now.getMonth() >= 9) y += 1;
  const out = [];
  while (out.length < n) { const k = TERMS[i]; if (summer || k !== "summer") out.push({ k, y }); i++; if (i > 2) { i = 0; y++; } }
  return out;
}
function simulateSummer(max) {
  const ds = doneSet(), seq = []; let g = 0, regular = true;
  const terms = termList(40, true); let ti = 0;
  while (spec().courses.some((c) => !ds.has(c)) && g++ < 30) {
    const term = terms[ti++], cap = term.k === "summer" ? 9 : max;
    const { out } = pickSem(ds, cap, [], false);
    if (!out.length && term.k !== "summer") break;
    out.forEach((c) => ds.add(c)); seq.push({ ...term, out });
    regular = !regular;
  }
  return seq.filter((s, i) => s.out.length || i < seq.length - 1);
}
function whatIfCard() {
  const base = simulate(PATH.max), last = termList(base.length, false)[base.length - 1];
  const sm = PATH.summer ? simulateSummer(PATH.max) : null, sl = sm && sm[sm.length - 1];
  const lbl = (x) => x ? `${t("wi.term." + x.k)} ${x.y}` : "—";
  const gain = sm ? termList(60, true).findIndex((x) => x.k === last.k && x.y === last.y) - termList(60, true).findIndex((x) => x.k === sl.k && x.y === sl.y) : 0;
  return `<section class="card whatif"><div class="card-h"><h2>${ic("split")}${t("wi.title")}</h2>${trust("demo", t("wi.estimate"))}</div>
    <p class="muted small">${t("wi.sub")}</p>
    <div class="switch"><label for="wi-summer">${t("wi.summer")}</label><input class="tog" type="checkbox" id="wi-summer" data-whatif="summer" ${PATH.summer ? "checked" : ""}></div>
    <div class="wi-cmp"><div class="wi-b"><small>${t("wi.now")}</small><b>${lbl(last)}</b><span class="muted small">${t("path.sems", { n: base.length })}</span></div>
      <span class="wi-arr">${ic(ar() ? "arrow-left" : "arrow-right")}</span>
      <div class="wi-b ${sm ? "on" : ""}"><small>${t("wi.with")}</small><b>${sm ? lbl(sl) : t("wi.turnOn")}</b>${sm ? `<span class="muted small">${t("wi.summers", { n: sm.filter((x) => x.k === "summer" && x.out.length).length })}</span>` : ""}</div></div>
    ${sm ? `<p class="callout ${gain > 0 ? "info" : ""}" style="margin-top:12px">${ic(gain > 0 ? "rocket" : "info")}<span>${gain > 0 ? t("wi.gain", { n: gain }) : t("wi.noGain")}</span></p>` : ""}
    <p class="note" style="margin-top:10px">${ic("info")}<span>${t("wi.note")}</span></p></section>`;
}

/* notes to review cards: simple line splitting, no AI */
let N2C = { text: "", code: "" };
function parseNotes(text) {
  const out = [];
  for (const raw of String(text).split(/\n+/)) {
    const line = raw.trim().replace(/^[-*•\d.)\s]+/, ""); if (line.length < 3) continue;
    let m = line.match(/^(.{2,140}?)\s*(?:\s[-–—]\s|:|=|؟|\?)\s*(.{2,300})$/);
    if (m) { const q = /[?؟]/.test(line.slice(m[1].length, m[1].length + 3)) ? m[1] + (ar() ? "؟" : "?") : m[1]; out.push({ f: q.trim(), b: m[2].trim() }); }
  }
  return out.slice(0, 40);
}
function notesModal() {
  const list = parseNotes(N2C.text), cs = current().length ? current() : spec().courses;
  const code = N2C.code || cs[0];
  return `<div class="modal" data-act="closemodal"><form class="sheet md" role="dialog" aria-modal="true" aria-labelledby="n2c-t" data-stop="1" data-form="n2c"><div class="sheet-h"><span class="chead-ic sm">${ic("wand-2")}</span><div class="grow"><b id="n2c-t">${t("n2c.title")}</b><small>${t("n2c.sub")}</small></div><button type="button" class="btn icon ghost" data-act="closemodal" aria-label="${esc(t("course.close"))}">${ic("x")}</button></div>
    <div class="sheet-b plain comp"><div class="form">
      <label for="n2c-c">${t("comp.course")}<select class="input" id="n2c-c" name="code" data-n2c="code">${cs.map((c) => `<option value="${c}" ${c === code ? "selected" : ""}>${c} · ${esc(cname(c))}</option>`).join("")}</select></label>
      <label class="full" for="n2c-text">${t("n2c.paste")}<textarea class="input" id="n2c-text" name="text" rows="6" maxlength="6000" data-n2c="text" placeholder="${esc(t("n2c.ph"))}">${esc(N2C.text)}</textarea></label></div>
      <p class="note">${ic("info")}<span>${t("n2c.how")}</span></p>
      <div id="n2c-prev">${n2cPreview(list)}</div></div>
    <div class="sheet-f end"><button type="button" class="btn" data-act="closemodal">${t("comp.cancel")}</button><button class="btn primary" type="submit" ${list.length ? "" : "disabled"}>${ic("layers")}${t("n2c.save", { n: list.length })}</button></div></form></div>`;
}
const n2cPreview = (list) => list.length ? `<p class="lab">${t("n2c.found", { n: list.length })}</p><div class="n2c-list">${list.slice(0, 6).map((x) => `<div class="n2c-it"><b>${esc(x.f)}</b><span>${esc(x.b)}</span></div>`).join("")}${list.length > 6 ? `<small class="muted">+${list.length - 6}</small>` : ""}</div>` : `<p class="muted small">${t("n2c.none")}</p>`;

/* my week: the sample timetable plus classes the student types in */
const WD = () => t("tt.days");
const sched = () => [...D.schedule, ...(S.mySched || [])];
function leadDays(d) { const s = d.en; return /final|midterm|exam/i.test(s) ? 5 : /quiz/i.test(s) ? 3 : /project|case|report|brief/i.test(s) ? 3 : 2; }
function startBy(d) { const n = d.inDays - leadDays(d); return n <= 0 ? t("rem.today") : n === 1 ? t("rem.tomorrow") : t("rem.inDays", { n }); }
function timetableView() {
  const days = [0, 1, 2, 3, 4], cs = current(), list = sched().filter((s) => cs.includes(s.code) || s.mine);
  const nx = nextLecture(true);
  return `<div class="page-h"><div><h1>${t("tt.title")}</h1><p>${t("tt.sub")}</p></div>${trust("demo", t("tt.sample"))}</div>
    <div class="ttgrid">${days.map((d) => { const it = list.filter((s) => s.days.includes(d)).sort((a, b) => a.at.localeCompare(b.at)); return `<section class="card ttday"><h3>${WD()[d]}</h3>${it.length ? it.map((s) => `<div class="ttc ${s.mine ? "mine" : ""}" style="--cc:${courseCol(s.code)}"><b class="ltr">${s.at}–${s.end}</b><a href="#course-${lc(s.code)}">${esc(cname(s.code))}</a><small>${t("day.room", { r: esc(s.room || "—") })}${s.mine ? ` · ${t("tt.mine")}` : ""}</small>${s.mine ? `<button class="btn icon sm ghost" data-act="ttdel" data-arg="${s.id}" aria-label="${esc(t("tt.del"))}">${ic("trash-2")}</button>` : ""}</div>`).join("") : `<p class="muted small">${t("tt.free")}</p>`}</section>`; }).join("")}</div>
    <div class="grid g-2" style="margin-top:16px">
      <form class="card" data-form="tt"><h2 class="mb">${ic("plus")}${t("tt.add")}</h2><p class="muted small" style="margin-bottom:10px">${t("tt.guide")}</p><div class="form">
        <label for="tt-c">${t("comp.course")}<select class="input" id="tt-c" name="code">${spec().courses.filter((c) => !doneSet().has(c)).map((c) => `<option value="${c}">${c} · ${esc(cname(c))}</option>`).join("")}</select></label>
        <label for="tt-r">${t("tt.room")}<input class="input ltr" id="tt-r" name="room" maxlength="12" placeholder="B-210"></label>
        <fieldset class="full ttdays"><legend>${t("tt.which")}</legend>${days.map((d) => `<label class="chip" for="ttd-${d}"><input type="checkbox" id="ttd-${d}" name="d${d}">${WD()[d]}</label>`).join("")}</fieldset>
        <label for="tt-a">${t("tt.from")}<input class="input ltr" type="time" id="tt-a" name="at" value="09:00" required></label>
        <label for="tt-e">${t("tt.to")}<input class="input ltr" type="time" id="tt-e" name="end" value="10:30" required></label></div>
        ${TTERR ? `<p class="ferr" role="alert">${ic("alert-circle")}${TTERR}</p>` : ""}
        <div class="row-btns" style="margin-top:12px"><button class="btn primary" type="submit">${ic("calendar-plus")}${t("tt.save")}</button></div>
        <p class="note" style="margin-top:10px">${ic("camera-off")}<span>${t("tt.noScan")}</span></p></form>
      <section class="card"><h2 class="mb">${ic("bell-ring")}${t("rem.title")}</h2><p class="muted small" style="margin-bottom:10px">${t("rem.sub")}</p>
        <div class="dl-list">${D.deadlines.filter((d) => cs.includes(d.code)).sort((a, b) => a.inDays - b.inDays).map((d) => `<a href="#course-${lc(d.code)}" class="dl-it"><span class="dl-d"><b>${d.inDays}</b><small>${t("ago.d", { n: "" }).trim()}</small></span><span><b>${esc(L(d))}</b><small>${esc(cname(d.code))} · <b class="startby">${startBy(d)}</b></small></span></a>`).join("")}</div>
        ${nx ? `<h3 class="sub-h">${t("lec.preview")}</h3>${lectureCard(nx, true)}` : ""}</section></div>`;
}
let TTERR = "";

/* before the lecture: a short warm-up for the next class */
function semWeek() { const n = new Date(), y = n.getFullYear(), starts = [new Date(y, 8, 14), new Date(y, 1, 8), new Date(y - 1, 8, 14)].filter((d) => d <= n).sort((a, b) => b - a); return Math.max(1, Math.min(16, Math.floor((n - starts[0]) / (7 * 864e5)) + 1)); }
function lastChapter(code) { const n = C[code].ch.length; return Math.max(0, Math.min(n - 1, Math.floor(((semWeek() - 1) * n) / 16) - 1)); }
function nextLecture(any) {
  const cs = current(), now = new Date(), wd = now.getDay(), mins = now.getHours() * 60 + now.getMinutes();
  const today = wd <= 4 ? sched().filter((s) => (cs.includes(s.code) || s.mine) && s.days.includes(wd)).sort((a, b) => a.at.localeCompare(b.at)) : [];
  const soon = today.find((s) => toMin(s.at) - mins >= 0 && toMin(s.at) - mins <= 60);
  if (soon || !any) return soon ? { ...soon, inMin: toMin(soon.at) - mins } : null;
  const later = today.find((s) => toMin(s.at) > mins); if (later) return { ...later, inMin: toMin(later.at) - mins };
  for (let k = 1; k <= 7; k++) { const d = (wd + k) % 7; if (d > 4) continue; const it = sched().filter((s) => (cs.includes(s.code) || s.mine) && s.days.includes(d)).sort((a, b) => a.at.localeCompare(b.at))[0]; if (it) return { ...it, inDays: k }; }
  return null;
}
function lectureCard(s, preview) {
  if (!s || !C[s.code]) return "";
  const i = lastChapter(s.code), when = s.inDays ? (s.inDays === 1 ? t("lec.tomorrow") : t("lec.inDays", { n: s.inDays })) : t("lec.inMin", { n: s.inMin });
  return `<section class="card lecture ${preview ? "pv" : ""}" style="--cc:${courseCol(s.code)}"><div class="card-h"><h2>${ic("presentation")}${t("lec.title")}</h2><span class="tag ltr">${s.at}</span></div>
    <p><b>${esc(cname(s.code))}</b> · ${when} · ${t("day.room", { r: esc(s.room || "—") })}</p>
    <p class="muted small" style="margin:6px 0 10px">${t("lec.last")}: <b>${esc(chname(s.code, i))}</b></p>
    <div class="row-btns"><a class="btn sm" href="#course-${lc(s.code)}-materials">${ic("file-text")}${t("lec.summary")}</a><button class="btn sm primary" data-act="warm" data-arg="${s.code}">${ic("layers")}${t("lec.warm")}</button></div>
    <p class="note" style="margin-top:10px">${ic("info")}<span>${t("lec.note")}</span></p></section>`;
}
const lectureWidget = () => lectureCard(nextLecture(false));

/* semester journey: each week is a stop on a 3D map */
function weekOf(dk) { const d = new Date(dk), n = new Date(), y = n.getFullYear(), st = [new Date(y, 8, 14), new Date(y, 1, 8), new Date(y - 1, 8, 14)].filter((x) => x <= n).sort((a, b) => b - a)[0]; return Math.floor((d - st) / (7 * 864e5)) + 1; }
function journeyView() {
  const cur = semWeek(), act = new Set((S.days || []).map(weekOf).filter((w) => w >= 1 && w <= 16));
  const order = Array.from({ length: 16 }, (_, i) => (i < 8 ? { x: 48 + i * 78, y: 88 + Math.cos(i * 1.3) * 18 } : { x: 48 + (15 - i) * 78, y: 232 + Math.sin(i * 1.3) * 18 }));
  const curve = `M${order[0].x} ${order[0].y}` + order.slice(1).map((p, i) => { const a = order[i]; return i === 7 ? ` C${a.x + 70} ${a.y} ${p.x + 70} ${p.y} ${p.x} ${p.y}` : ` S${(a.x + p.x) / 2} ${(a.y + p.y) / 2 + (i % 2 ? 18 : -18)} ${p.x} ${p.y}`; }).join("");
  const st = order.map((p, i) => { const w = i + 1, k = w === cur ? "now" : w > cur ? "fut" : act.has(w) ? "lit" : "quiet"; return `<g class="stn ${k}" transform="translate(${p.x} ${p.y})"><circle r="${w === 8 || w === 16 ? 15 : 11}"/>${w === 8 ? `<path d="M-3 -24v-16l14 6-14 6" class="flg"/>` : ""}${w === 16 ? `<path d="M-8 -22h16l-3 10h-10z" class="flg"/>` : ""}<text y="4">${w}</text></g>`; }).join("");
  const lit = [...act].filter((w) => w <= cur).length;
  return `<div class="page-h"><div><h1>${t("jr.title")}</h1><p>${t("jr.sub", { w: cur })}</p></div>${trust("self", t("week.private"))}</div>
    <section class="card jcard"><div class="jmap"><svg viewBox="0 0 640 320" class="jsvg" role="img" aria-label="${esc(t("jr.aria", { w: cur, n: lit }))}"><defs><linearGradient id="jr-g" x1="0" x2="1"><stop offset="0" stop-color="#3A5C8C"/><stop offset="1" stop-color="#63A7D4"/></linearGradient></defs><path d="${curve}" class="jroad"/><path d="${curve}" class="jroad2"/>${st}</svg></div>
      <div class="jleg"><span><i class="lg lit"></i>${t("jr.lit")}</span><span><i class="lg quiet"></i>${t("jr.quiet")}</span><span><i class="lg now"></i>${t("jr.now")}</span><span>${ic("flag")}${t("jr.mid")}</span><span>${ic("trophy")}${t("jr.end")}</span></div>
      <p class="note">${ic("info")}<span>${t("jr.note")}</span></p></section>
    ${letterCard()}`;
}

/* a letter to yourself, sealed until the end of the semester */
function semEnd() { const n = new Date(), y = n.getFullYear(), m = n.getMonth(); return m >= 8 || m === 0 ? new Date(m === 0 ? y : y + 1, 0, 25) : new Date(y, 5, 10); }
function letterCard() {
  const l = S.letter, end = semEnd(), open = l && (l.opened || Date.now() >= end.getTime());
  if (!l) return `<form class="card letter" data-form="letter"><h2 class="mb">${ic("mail")}${t("letter.title")}</h2><p class="muted small" style="margin-bottom:10px">${t("letter.sub", { d: fmtDate(end, { day: "numeric", month: "long", year: "numeric" }) })}</p>
    <label class="sr" for="lt-text">${t("letter.title")}</label><textarea class="input" id="lt-text" name="text" rows="5" maxlength="2000" placeholder="${esc(t("letter.ph"))}"></textarea>
    <div class="row-btns" style="margin-top:12px"><button class="btn primary" type="submit">${ic("lock")}${t("letter.seal")}</button></div><p class="note" style="margin-top:10px">${ic("shield-check")}<span>${t("letter.private")}</span></p></form>`;
  if (!open) return `<section class="card letter sealed"><div class="env" aria-hidden="true"><span class="flap"></span><span class="seal">U</span></div><div><h2>${t("letter.sealed")}</h2><p class="muted">${t("letter.opens", { d: fmtDate(end, { day: "numeric", month: "long", year: "numeric" }) })}</p>
    <div class="row-btns" style="margin-top:12px"><button class="btn sm" data-act="letter" data-arg="early">${ic("mail-open")}${t("letter.early")}</button><button class="btn sm ghost" data-act="letter" data-arg="del">${ic("trash-2")}${t("letter.del")}</button></div></div></section>`;
  return `<section class="card letter opened"><h2 class="mb">${ic("mail-open")}${t("letter.from", { d: fmtDate(new Date(l.ts), { day: "numeric", month: "long" }) })}</h2><p class="lt-body">${esc(l.text).replace(/\n/g, "<br>")}</p><div class="row-btns" style="margin-top:12px"><button class="btn sm ghost" data-act="letter" data-arg="del">${ic("trash-2")}${t("letter.del")}</button></div></section>`;
}

/* group challenge and silent study, both on the study rooms page */
const wkKey = () => dayKey(new Date(Date.now() - new Date().getDay() * 864e5));
function myWeek(kind) { let n = 0; for (let i = 0; i < 7; i++) n += (S.kday?.[dayKey(new Date(Date.now() - i * 864e5))] || {})[kind] || 0; return n; }
function groupChallenge() {
  const goal = 300, others = 120 + (hashN(wkKey() + S.spec) % 90), mine = myWeek("cards"), sum = Math.min(goal, others + mine), pct = Math.round((sum / goal) * 100);
  return `<section class="card grpch"><div class="card-h"><h2>${ic("users-round")}${t("grp.title")}</h2>${trust("demo", t("grp.sample"))}</div>
    <p class="muted small">${t("grp.sub", { n: goal })}</p>
    <div class="gbar big"><i style="width:${pct}%"></i></div>
    <p class="grp-n"><b>${sum}</b> / ${goal} · ${t("grp.mine", { n: mine })}</p>
    <div class="row-btns"><a class="btn sm primary" href="#cards">${ic("layers")}${t("grp.go")}</a></div>
    <p class="note" style="margin-top:10px">${ic("shield-check")}<span>${t("grp.noRank")}</span></p></section>`;
}
function silentHall() {
  const n = 9 + (hashN(dayKey() + String(new Date().getHours())) % 14), on = !!S.pomo?.silent && S.pomo.mode !== "done";
  return `<section class="card silent ${on ? "on" : ""}"><div class="card-h"><h2>${ic("volume-x")}${t("silent.title")}</h2>${trust("demo", t("silent.sample"))}</div>
    <div class="sdots" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i style="--i:${i}"></i>`).join("")}</div>
    <p class="muted small">${t("silent.sub", { n })}</p>
    <div class="row-btns" style="margin-top:10px">${on ? `<button class="btn sm" data-act="pomo" data-arg="stop">${ic("log-out")}${t("silent.leave")}</button>` : `<button class="btn sm primary" data-act="silent">${ic("timer")}${t("silent.join")}</button>`}</div>
    <p class="note" style="margin-top:10px">${ic("eye-off")}<span>${t("silent.note")}</span></p></section>`;
}

/* word of the day from your field */
function wordToday() {
  const list = D.words.filter((w) => w.spec === "all" || w.spec === S.spec), n = hashN(dayKey() + "w"), w = list[n % list.length];
  const others = list.filter((x) => x !== w), o1 = others[(n >>> 3) % others.length], o2 = others.filter((x) => x !== o1)[(n >>> 6) % (others.length - 1)];
  const opts = [w, o1, o2].sort((a, b) => hashN(a.t + dayKey()) - hashN(b.t + dayKey()));
  return { w, opts };
}
function wordCard() {
  const { w, opts } = wordToday(), got = S.word?.d === dayKey() ? S.word : null, def = (x) => (S.lang === "ar" ? x.d : x.en);
  return `<section class="card wordc"><div class="card-h"><h2>${ic("book-a")}${t("word.title")}</h2><span class="muted small">${t("word.streak", { n: S.cnt.word || 0 })}</span></div>
    <p class="word-t"><b class="ltr">${esc(w.t)}</b><small>${esc(w.ar)}</small></p><p class="muted small">${t("word.q")}</p>
    <div class="word-o">${opts.map((x) => { const st = got ? (x === w ? "ok" : got.pick === x.t ? "no" : "") : ""; return `<button class="wopt ${st}" data-act="word" data-arg="${esc(x.t)}" ${got ? "disabled" : ""}>${st === "ok" ? ic("check") : st === "no" ? ic("x") : ""}<span>${esc(def(x))}</span></button>`; }).join("")}</div>
    ${got ? `<p class="small" style="margin-top:8px">${got.ok ? t("word.right") : t("word.wrong")}</p>` : ""}</section>`;
}

/* badges added in v6 */
BADGES.push(["pomo1", "timer-reset", () => S.cnt.pomo >= 1], ["word5", "book-a", () => S.cnt.word >= 5]);

/* settings: motion and feel */
function flowCard() {
  const sw = (id, k, label) => `<div class="switch"><label for="${id}">${label}</label><input class="tog" type="checkbox" id="${id}" data-set="${k}" ${S[k] ? "checked" : ""}></div>`;
  return `<section class="card"><h2>${t("flow.title")}</h2>
    ${sw("st-tod", "tod", t("flow.tod"))}${sw("st-spec", "specTint", t("flow.spec"))}${sw("st-swipe", "swipe", t("flow.swipe"))}${sw("st-sound", "sound", t("flow.sound"))}
    <p class="note">${ic("info")}<span>${t("flow.note")}</span></p></section>`;
}

/* home widget sizes, and drag to reorder in the layout sheet */
const hw = (k, html) => (html ? `<div class="hw hw-${S.home.size?.[k] || "m"}" data-w="${k}">${html}</div>` : "");
let HDRAG = null;
document.addEventListener("dragstart", (e) => { const r = e.target.closest?.(".hcfg[data-hk]"); if (!r) return; HDRAG = r.dataset.hk; e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", HDRAG); } catch {} r.classList.add("drag"); });
document.addEventListener("dragover", (e) => { const r = e.target.closest?.(".hcfg[data-hk]"); if (!r || !HDRAG) return; e.preventDefault(); document.querySelectorAll(".hcfg.over").forEach((x) => x.classList.remove("over")); r.classList.add("over"); });
document.addEventListener("dragend", () => { HDRAG = null; document.querySelectorAll(".hcfg.drag, .hcfg.over").forEach((x) => x.classList.remove("drag", "over")); });
document.addEventListener("drop", (e) => {
  const r = e.target.closest?.(".hcfg[data-hk]"); if (!r || !HDRAG) return; e.preventDefault();
  const o = S.home.order, from = o.indexOf(HDRAG), to = o.indexOf(r.dataset.hk); HDRAG = null;
  if (from < 0 || to < 0 || from === to) return; o.splice(to, 0, o.splice(from, 1)[0]); save(); render();
});

function act6(a, arg, c, x) {
  switch (a) {
    case "pomo": pomoAct(arg); if (["stop", "start", "break"].includes(arg) && ["rooms"].includes(parse().v)) render(); return true;
    case "pomostart": pomoStart(+arg || 25); MODAL = null; render(); return true;
    case "silent": pomoStart(25, "focus", true); render(); return true;
    case "notes": N2C = { text: "", code: "" }; MODAL = { kind: "n2c" }; render(); setTimeout(() => document.getElementById("n2c-text")?.focus(), 30); return true;
    case "ttdel": S.mySched = S.mySched.filter((s) => s.id !== arg); save(); render(); toast(t("tt.deleted")); return true;
    case "warm": CARDF = arg; go("cards"); return true;
    case "letter":
      if (arg === "early") { S.letter.opened = true; save(); render(); }
      if (arg === "del") { S.letter = null; save(); render(); toast(t("letter.deleted")); }
      return true;
    case "word": { if (S.word?.d === dayKey()) return true; const { w } = wordToday(), ok = arg === w.t; S.word = { d: dayKey(), pick: arg, ok }; if (ok) { S.cnt.word = (S.cnt.word || 0) + 1; sound("tick"); } markDay("wordtry"); save(); render(); return true; }
    case "hsize": S.home.size = { ...(S.home.size || {}), [c]: x }; save(); render(); return true;
  }
  return false;
}
function change6(el) {
  if (el.dataset.whatif) { PATH.summer = el.checked; render(); return true; }
  if (el.dataset.n2c) { N2C[el.dataset.n2c] = el.value; if (el.dataset.n2c === "code") render(); return true; }
  const k = el.dataset.set;
  if (["tod", "specTint", "swipe", "sound"].includes(k)) { S[k] = el.checked; save(); render(); if (k === "sound" && el.checked) sound("tick"); return true; }
  if (k === "frame") { if (frameOn(el.value)) { S.frame = el.value; save(); render(); toast(t("frame.saved")); } return true; }
  return false;
}
function input6(el) {
  if (el.id === "n2c-text") { N2C.text = el.value; const list = parseNotes(el.value), p = document.getElementById("n2c-prev"); if (p) p.innerHTML = n2cPreview(list); const b = el.closest("form")?.querySelector("[type=submit]"); if (b) { b.disabled = !list.length; b.lastChild.textContent = t("n2c.save", { n: list.length }); } return true; }
  return false;
}
function form6(kind, f) {
  const fd = new FormData(f);
  if (kind === "n2c") {
    const list = parseNotes(String(fd.get("text") || "")), code = String(fd.get("code") || "");
    if (!list.length || !C[code]) return true;
    S.myCards = [...(S.myCards || []), ...list.map((x, i) => ({ id: Date.now().toString(36) + i, c: code, f: x.f.slice(0, 200), b: x.b.slice(0, 400) }))]; save();
    MODAL = null; CARDF = code; render(); toast(t("n2c.saved", { n: list.length })); return true;
  }
  if (kind === "tt") {
    const days = [0, 1, 2, 3, 4].filter((d) => fd.get("d" + d)), at = String(fd.get("at") || ""), end = String(fd.get("end") || ""), code = String(fd.get("code") || "");
    TTERR = !days.length ? t("tt.errDays") : !(at < end) ? t("tt.errTime") : "";
    if (!TTERR && C[code]) { S.mySched = [...(S.mySched || []), { id: "my" + Date.now().toString(36), code, days, at, end, room: String(fd.get("room") || "").trim().slice(0, 12), mine: true }]; save(); toast(t("tt.saved")); }
    render(); return true;
  }
  if (kind === "letter") { const text = String(fd.get("text") || "").trim(); if (!text) return true; S.letter = { text: text.slice(0, 2000), ts: Date.now() }; save(); render(); toast(t("letter.sealedT")); return true; }
  return false;
}

/* ── v3: shared helpers ─────────────────────────────────────────────────── */
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function streak() { let n = 0; const d = new Date(); if (!S.days.includes(dayKey(d))) d.setDate(d.getDate() - 1); while (S.days.includes(dayKey(d))) { n++; d.setDate(d.getDate() - 1); } return n; }
const locale = () => (ar() ? "ar-JO-u-nu-latn" : "en-GB");
function dateAt(inDays, hm = "09:00") { const d = new Date(); d.setDate(d.getDate() + inDays); d.setHours(+hm.slice(0, 2), +hm.slice(3, 5), 0, 0); return d; }
const fmtDate = (d, o = { weekday: "short", day: "numeric", month: "short" }) => new Intl.DateTimeFormat(locale(), o).format(d);
function download(name, mime, text) {
  const u = URL.createObjectURL(new Blob([text], { type: mime })), a = document.createElement("a");
  a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000);
}
const TRUSTI = { official: "badge-check", prof: "graduation-cap", student: "user-round", ai: "sparkles", unverified: "circle-dashed", demo: "flask-conical", self: "pencil-line" };
const trust = (k, label) => `<span class="trust tr-${k}">${ic(TRUSTI[k])}${label || t("trust." + k)}</span>`;
const focusBlocked = (v) => S.focus && ["community", "comm", "messages", "market", "events", "user"].includes(v);

/* ── moderation before anything is posted ──────────────────────────────── */
let PENDING = null;
function modCheck(text) {
  if (/تسريب|مسرّب|مسرب|مسربة|أسئلة الامتحان|إجابات الامتحان|ورقة الامتحان|\bleak(ed)?\b|answer key|exam answers|exam questions/i.test(text)) return "leak";
  if (/(\+?\d[\d\s-]{7,}\d)/.test(text) || /[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(text)) return "phone";
  return null;
}
function guard(text, fn) {
  const k = modCheck(text);
  if (!k) { fn(); return; }
  PENDING = fn; MODAL = { kind: "mod", k, prev: MODAL }; render();
}

/* ── command palette ───────────────────────────────────────────────────── */
let CMDQ = "", CMDI = 0;
function cmdItems() {
  const raw = CMDQ.trim(), q = norm(raw.replace(/^(ask|اسأل)\s*/i, ""));
  const out = [];
  const add = (kind, icon, label, sub, attr) => out.push({ kind, icon, label, sub, attr });
  if (S.role === "student") {
    for (const c of current()) add("course", "sparkles", t("course.chatWith", { c: cname(c) }), c, `href="#course-${lc(c)}"`);
    for (const c of spec().courses.filter((x) => !current().includes(x))) add("course", "book-open", cname(c), c, `href="#course-${lc(c)}-about"`);
  }
  for (const g of navGroups()) for (const [k, i] of g.items) add("nav", i, t("nav." + navKey(k)), t("cmd.go"), `href="#${k}"`);
  for (const id of Object.keys(D.people)) add("person", "user-round", pname(id), L(D.people[id].title), `href="#u-${id}"`);
  for (const c of D.communities) add("comm", c.icon, L(c.name), t("comm.kind." + c.kind), `href="#c-${c.id}"`);
  add("act", "circle-help", t("feed.q"), t("cmd.actions"), `data-act="compose" data-arg="question||"`);
  add("act", isDark() ? "sun" : "moon", t("theme.toggle"), t("cmd.actions"), `data-act="theme"`);
  if (S.role === "student") { add("act", "timer-reset", t("pomo.chip"), t("cmd.actions"), `data-act="pomostart" data-arg="25"`); add("act", "wand-2", t("n2c.btn"), t("cmd.actions"), `data-act="notes"`); }
  add("act", "focus", t("focus.toggle"), t("cmd.actions"), `data-act="focus"`);
  if (S.role === "student") for (const [k, i] of [["recap", "film"], ["offline", "cloud-download"]]) add("nav", i, t("nav." + k), t("cmd.go"), `href="#${k}"`);
  add("act", "keyboard", t("keys.title"), t("cmd.actions"), `data-act="keys"`);
  add("act", "languages", t("switchLangLabel"), t("cmd.actions"), `data-act="lang"`);
  let list = q ? out.filter((x) => norm(x.label + " " + x.sub).includes(q)) : out.slice(0, 9);
  if (raw && S.role === "student" && (/^(ask|اسأل)/i.test(raw) || !list.length)) {
    const asks = current().slice(0, 3).map((c) => ({ kind: "ask", icon: "message-circle-question", label: t("cmd.ask", { c: cname(c), q: raw.replace(/^(ask|اسأل)\s*/i, "") }), sub: c, attr: `data-act="cmdask" data-arg="${c}|${esc(raw.replace(/^(ask|اسأل)\s*/i, ""))}"` }));
    list = /^(ask|اسأل)/i.test(raw) ? [...asks, ...list] : [...list, ...asks];
  }
  return list.slice(0, 12);
}
function cmdList() {
  const items = cmdItems();
  if (CMDI >= items.length) CMDI = 0;
  return items.length ? items.map((x, i) => `<${x.attr.startsWith("href") ? "a" : "button"} class="cmd-it ${i === CMDI ? "on" : ""}" ${x.attr} role="option" aria-selected="${i === CMDI}">${ic(x.icon)}<span class="tx"><b>${esc(x.label)}</b><small>${esc(x.sub)}</small></span>${i === CMDI ? `<kbd>↵</kbd>` : ""}</${x.attr.startsWith("href") ? "a" : "button"}>`).join("") : `<p class="muted" style="padding:16px">${t("cmd.none")}</p>`;
}
function cmdModal() {
  return `<div class="modal top" data-act="closemodal"><div class="sheet md cmd" role="dialog" aria-modal="true" aria-label="${esc(t("cmd.open"))}" data-stop="1">
    <div class="cmd-in">${ic("search")}<label class="sr" for="cmd-q">${t("cmd.open")}</label><input id="cmd-q" autocomplete="off" placeholder="${esc(t("cmd.ph"))}" value="${esc(CMDQ)}" role="combobox" aria-controls="cmd-list" aria-expanded="true"><kbd>Esc</kbd></div>
    <div class="cmd-list" id="cmd-list" role="listbox">${cmdList()}</div></div></div>`;
}
function openCmd() { CMDQ = ""; CMDI = 0; MODAL = { kind: "cmd" }; render(); setTimeout(() => document.getElementById("cmd-q")?.focus(), 20); }

/* ── onboarding ────────────────────────────────────────────────────────── */
let ONB = 1;
function onboarding() {
  const ds = doneSet();
  const steps = `<div class="onb-dots">${[1, 2, 3].map((n) => `<i class="${n <= ONB ? "on" : ""}"></i>`).join("")}</div>`;
  let body = "";
  if (ONB === 1) body = `<h1>${t("onb.t1")}</h1><p class="muted">${t("onb.b1")}</p>
    <div class="onb-specs">${Object.keys(D.specs).map((k) => `<button class="onb-spec" data-act="onbspec" data-arg="${k}" aria-pressed="${S.spec === k}"><span class="cic xl k-major">${ic(k === "hm" ? "concierge-bell" : "briefcase")}</span><b>${esc(specName(k))}</b><small>${esc(L(D.faculty))}</small></button>`).join("")}</div>
    <p class="lab">${t("profile.level")}</p><div class="opts">${[1, 2, 3, 4].map((y) => `<button class="chip" data-act="onbyear" data-arg="${y}" aria-pressed="${S.year === y}">${t("yearOrdinal")[y - 1]}</button>`).join("")}</div>`;
  if (ONB === 2) {
    const levels = [...new Set(spec().courses.map((c) => C[c].level))].sort();
    body = `<h1>${t("onb.t2")}</h1><p class="muted">${t("onb.b2")}</p><div class="onb-courses">${levels.map((lv) => `<h3>${t("yearOrdinal")[lv - 1]}</h3><div class="onb-grid">${spec().courses.filter((c) => C[c].level === lv).map((c) => `<label class="onb-c ${ds.has(c) ? "on" : ""}"><input type="checkbox" data-onb="${c}" ${ds.has(c) ? "checked" : ""}><span class="ltr">${c}</span><b>${esc(cname(c))}</b></label>`).join("")}</div>`).join("")}</div>`;
  }
  if (ONB === 3) body = `<h1>${t("onb.t3")}</h1><p class="muted">${t("onb.b3")}</p><div class="list" style="margin-top:14px">${D.communities.filter((c) => c.kind !== "cross" && (c.kind !== "major" || c.id === S.spec)).map(commRow).join("")}</div>
    <p class="note" style="margin-top:14px">${ic("shield-check")}<span>${t("onb.privacy")}</span></p>`;
  return `<div class="auth onb"><span class="blob b1"></span><span class="blob b2"></span>
    <header class="auth-top">${logo("#")}<button class="btn soft sm" data-act="onbskip">${t("onb.skip")}</button></header>
    <main class="auth-card onb-card" id="main"><div class="onb-art">${illo(["path", "done", "chat"][ONB - 1])}</div><div class="onb-h">${steps}<small class="muted">${t("onb.step", { n: ONB })}</small></div>${body}
      <div class="onb-f">${ONB > 1 ? `<button class="btn" data-act="onbgo" data-arg="-1">${ic(ar() ? "arrow-right" : "arrow-left")}${t("onb.back")}</button>` : "<span></span>"}
        ${ONB < 3 ? `<button class="btn primary" data-act="onbgo" data-arg="1">${t("onb.next")}${ic(ar() ? "arrow-left" : "arrow-right")}</button>` : `<button class="btn primary" data-act="onbskip">${ic("check")}${t("onb.finish")}</button>`}</div></main></div>`;
}

/* ── graduation path ───────────────────────────────────────────────────── */
let PATH = { max: 15, skip: "", summer: false };
const toMin = (x) => +x.slice(0, 2) * 60 + +x.slice(3, 5);
function clash(a, b) {
  const A = D.schedule.find((s) => s.code === a), B = D.schedule.find((s) => s.code === b);
  return !!(A && B && A.days.some((d) => B.days.includes(d)) && toMin(A.at) < toMin(B.end) && toMin(B.at) < toMin(A.end));
}
const unlockN = (c) => spec().courses.filter((d) => (C[d].pre || []).some((g) => g.includes(c))).length;
function pickSem(ds, max, exclude = [], timetable = true) {
  const open = spec().courses.filter((c) => !ds.has(c) && !exclude.includes(c) && (C[c].pre || []).every((g) => g.some((x) => ds.has(x))));
  open.sort((a, b) => unlockN(b) - unlockN(a) || C[a].level - C[b].level || a.localeCompare(b));
  const out = [], clashes = []; let cr = 0;
  for (const c of open) {
    if (cr + C[c].cr > max) continue;
    const k = timetable ? out.find((o) => clash(o, c)) : null;
    if (k) { clashes.push([c, k]); continue; }
    out.push(c); cr += C[c].cr;
  }
  return { out, cr, clashes };
}
function simulate(max, skipFirst) {
  const ds = doneSet(), sems = []; let guardN = 0;
  while (spec().courses.some((c) => !ds.has(c)) && guardN++ < 14) {
    const { out } = pickSem(ds, max, sems.length === 0 && skipFirst ? [skipFirst] : [], sems.length === 0);
    if (!out.length) { if (sems.length === 0 && skipFirst) { sems.push([]); continue; } break; }
    out.forEach((c) => ds.add(c)); sems.push(out);
  }
  return sems;
}
function pathView() {
  const ds = doneSet(), next = pickSem(ds, PATH.max), sems = simulate(PATH.max), alt = PATH.skip ? simulate(PATH.max, PATH.skip) : null;
  if (!spec().courses.some((c) => !ds.has(c))) return `<div class="page-h"><div><h1>${t("path.title")}</h1></div></div><div class="card empty">${illo("path")}<h3>${t("path.done")}</h3></div>`;
  const delay = alt ? alt.length - sems.length : 0;
  const crs = [12, 15, 18].map((n) => `<button class="chip" data-act="pathmax" data-arg="${n}" aria-pressed="${PATH.max === n}">${n}</button>`).join("");
  return `<div class="page-h"><div><h1>${t("path.title")}</h1><p>${t("path.sub")}</p></div><a class="btn" href="#plan">${ic("git-fork")}${t("nav.plan")}</a></div>
    <div class="grid g-dash">
      <section class="card"><div class="card-h"><h2>${t("path.next")}</h2><span class="badge b-open">${t("path.cr", { n: next.cr })}</span></div>
        <div class="field"><span class="lab">${t("path.max")}</span><div class="opts">${crs}</div></div>
        <div class="list">${next.out.map((c) => `<a class="row" href="#course-${lc(c)}-about"><span class="ic ic-open">${ic("circle-dot")}</span><span class="tx"><b>${esc(cname(c))}</b><small><span class="ltr">${c}</span> · ${t("credits", { n: C[c].cr })}${unlockN(c) ? " · " + t("path.why", { n: unlockN(c) }) : ""}</small></span>${(() => { const s = D.schedule.find((x) => x.code === c); return s ? `<small class="muted ltr">${s.at}</small>` : ""; })()}</a>`).join("")}</div>
        ${next.clashes.map(([c, k]) => `<p class="note" style="margin-top:8px">${ic("calendar-x")}<span>${esc(cname(c))} · ${t("path.clash", { c: esc(cname(k)) })}</span></p>`).join("")}
        <div class="row-btns" style="margin-top:16px"><button class="btn primary" data-act="pathadopt">${ic("check")}${t("path.adopt")}</button></div>
        ${S.nextSem ? `<p class="note" style="margin-top:10px">${ic("bookmark-check")}<span>${t("path.saved")}: ${S.nextSem.map((c) => `<span class="ltr">${c}</span>`).join(" · ")}</span></p>` : ""}</section>
      <section class="card grad"><span class="cic xl k-cross">${ic("graduation-cap")}</span><small>${t("path.grad")}</small><b>${t("path.sems", { n: sems.length })}</b>
        <label class="lab" for="path-skip" style="margin-top:16px">${t("path.skip")}</label><select class="input" id="path-skip" data-path="skip"><option value="">${t("path.skipNone")}</option>${next.out.map((c) => `<option value="${c}" ${PATH.skip === c ? "selected" : ""}>${c} · ${esc(cname(c))}</option>`).join("")}</select>
        ${PATH.skip ? `<div class="callout ${delay > 0 ? "" : "info"}" style="margin-top:12px">${ic(delay > 0 ? "alert-triangle" : "check-circle-2")}<span>${delay > 0 ? t("path.delay", { c: esc(cname(PATH.skip)), n: delay }) : t("path.noDelay", { c: esc(cname(PATH.skip)) })}</span></div>` : ""}
        <p class="note" style="margin-top:12px">${ic("info")}<span>${t("path.note")}</span></p></section>
    </div>
    ${whatIfCard()}
    <h2 style="margin:22px 0 12px">${t("path.timeline")}</h2>
    <div class="semline">${sems.map((s, i) => `<section class="card sem"><div class="card-h"><h3>${t("path.sem", { n: i + 1 })}</h3><span class="muted small">${t("path.cr", { n: s.reduce((a, c) => a + C[c].cr, 0) })}</span></div>${s.map((c) => `<a class="tag code" href="#course-${lc(c)}-about"><span class="ltr">${c}</span></a>`).join(" ")}<p class="small muted" style="margin-top:8px">${s.map((c) => esc(cname(c))).join(" · ")}</p></section>`).join("")}</div>`;
}

/* ── exam night (course tab) ───────────────────────────────────────────── */
function examTab(c) {
  const dl = D.deadlines.find((d) => d.code === c), days = dl ? dl.inDays : 7;
  const ms = Math.max(0, dateAt(days).getTime() - Date.now()), d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5);
  const ex = (S.exam[c] ??= { chs: [] }), done = ex.chs.length, total = C[c].ch.length;
  const top = allPosts().filter((p) => p.course === c && p.type === "question").sort((a, b) => helpfulN(b) - helpfulN(a)).slice(0, 3);
  const due = cardPool().filter((x) => x.c === c).length;
  return `<div class="grid g-dash">
    <section class="card exam-hero"><span class="badge b-demo">${ic("flask-conical")}${t("exam.date")}</span><h2>${t("exam.title")}</h2>
      <div class="count"><div><b>${d}</b><small>${ar() ? "يوم" : "days"}</small></div><div><b>${h}</b><small>${ar() ? "ساعة" : "hours"}</small></div></div>
      <p class="muted small">${fmtDate(dateAt(days), { weekday: "long", day: "numeric", month: "long" })} · <span class="ltr">09:00</span></p>
      <div class="row-btns" style="margin-top:14px">${D.questions[c] ? `<button class="btn primary" data-act="exampr" data-arg="${c}">${ic("target")}${t("exam.practice")}</button>` : ""}${due ? `<button class="btn" data-act="cardsfor" data-arg="${c}">${ic("layers")}${t("exam.cards")}</button>` : ""}</div>
      <p class="note" style="margin-top:14px">${ic("moon")}<span>${t("exam.tips")}</span></p></section>
    <section class="card"><div class="card-h"><h2>${t("exam.chapters")}</h2><span class="muted small">${t("exam.progress", { n: done, t: total })}</span></div>
      <div class="bar" style="margin-bottom:14px"><i style="width:${(done / total) * 100}%"></i></div>
      <div class="list">${C[c].ch.map((_, i) => `<label class="chk ${ex.chs.includes(i) ? "on" : ""}"><input type="checkbox" data-exam="${c}|${i}" ${ex.chs.includes(i) ? "checked" : ""}><span>${i + 1}. ${esc(chname(c, i))}</span></label>`).join("")}</div>
      <h3 class="sub-h">${t("exam.sums")}</h3><div class="files">${files(c).filter((f) => f.type === "sum").map((f) => `<div class="file"><span class="ft sum">SUM</span><span class="tx"><b>${esc(fileTitle(f))}</b><small>${fileMeta(f)}</small></span><span class="acts"><button class="btn sm" data-act="file" data-arg="${f.id}">${ic("eye")}${t("mat.openFile")}</button></span></div>`).join("")}</div></section>
  </div>
  <section style="margin-top:16px"><h2 class="mb">${t("exam.top")}</h2>${top.length ? feedHTML(top) : `<p class="muted">${t("exam.none")}</p>`}</section>`;
}

/* ── review cards (spaced repetition) ──────────────────────────────────── */
let CARDF = "all", FLIP = false;
const INTERVAL = [0, 1, 3, 7, 16, 35], NEWPERDAY = 15;
function cardPool() { const out = (S.myCards || []).filter((m) => C[m.c] && inPlan(m.c)).map((m) => ({ id: "my~" + m.id, c: m.c, my: m })); for (const c of Object.keys(D.questions)) if (inPlan(c)) D.questions[c].forEach((q, i) => out.push({ id: c + "~" + i, c, i })); return out; }
function cardFace(x) { if (x.my) return { front: x.my.f, back: x.my.b, expl: t("n2c.mine") }; const q = D.questions[x.c][x.i], tx = q[S.lang]; return { front: tx.q, back: q.type === "tf" ? (q.a ? t("pr.trueL") : t("pr.falseL")) : tx.o[q.a], expl: tx.e }; }
function cardQueue(f = CARDF) {
  const now = Date.now(), pool = cardPool().filter((x) => f === "all" || x.c === f);
  const due = pool.filter((x) => S.cards[x.id] && S.cards[x.id].due <= now), fresh = pool.filter((x) => !S.cards[x.id]);
  const newLeft = Math.max(0, NEWPERDAY - (S.newDay?.d === dayKey() ? S.newDay.n : 0)); // at most 15 new cards a day
  return { pool, due, fresh, learned: pool.filter((x) => S.cards[x.id] && S.cards[x.id].box >= 3), queue: [...due, ...fresh.slice(0, newLeft)] };
}
function rateCard(id, g) {
  if (!S.cards[id]) S.newDay = { d: dayKey(), n: (S.newDay?.d === dayKey() ? S.newDay.n : 0) + 1 };
  const cur = S.cards[id] || { box: 0 }, box = g === "again" ? 0 : g === "hard" ? Math.max(1, cur.box) : g === "good" ? Math.min(5, cur.box + 1) : Math.min(5, cur.box + 2);
  S.cards[id] = { box, due: g === "again" ? Date.now() + 10 * 6e4 : Date.now() + INTERVAL[box] * 864e5 };
  FLIP = false; markDay("cards"); save(); render();
  if (!cardQueue().queue.length) celebrate(t("fx.cardsDone"));
}
function cardsView() {
  const courses = [...new Set(cardPool().map((x) => x.c))];
  const q = cardQueue(), cur = q.queue[0];
  const chips = [["all", t("cards.all")], ...courses.map((c) => [c, c])].map(([k, l]) => `<button class="chip" data-act="cardf" data-arg="${k}" aria-pressed="${CARDF === k}"><span class="ltr">${esc(l)}</span></button>`).join("");
  const face = cur && cardFace(cur);
  return `<div class="page-h"><div><h1>${t("cards.title")}</h1><p>${t("cards.sub")}</p></div><div class="row-btns"><button class="btn" data-act="notes">${ic("wand-2")}${t("n2c.btn")}</button><span class="streak">${ic("flame")}${streak() ? t("home.streak", { n: streak() }) : t("home.streak0")}</span></div></div>
    <div class="filters scroll" role="group" style="margin-bottom:14px">${chips}</div>
    <div class="grid g-stats3" style="margin-bottom:16px">${[["due", q.due.length, "clock"], ["fresh", q.fresh.length, "sparkle"], ["learned", q.learned.length, "check-circle-2"]].map(([k, v, i]) => `<div class="card stat"><span class="stat-ic">${ic(i)}</span><b>${v}</b><span class="lab">${t("cards." + k)}</span></div>`).join("")}</div>
    ${cur ? `<div class="flash-wrap"><button class="flash ${FLIP ? "flip" : ""}" data-act="flip" aria-label="${esc(t("cards.flip"))}" aria-pressed="${FLIP}">
        <span class="face fr"><small class="ltr">${cur.c}</small><b>${esc(face.front)}</b><em>${t("cards.flip")}</em></span>
        <span class="face bk"><small class="ltr">${cur.c}</small><b>${esc(face.back)}</b><span>${esc(face.expl)}</span></span></button>
      <p class="muted small" style="text-align:center">${t("cards.left", { n: q.queue.length })} · ${t("cards.from", { c: esc(cname(cur.c)) })}</p>
      ${FLIP ? `<div class="rate">${[["again", "rotate-ccw"], ["hard", "turtle"], ["good", "thumbs-up"], ["easy", "zap"]].map(([g, i]) => `<button class="btn r-${g}" data-act="rate" data-arg="${cur.id}|${g}">${ic(i)}${t("cards." + g)}</button>`).join("")}</div>` : `<div class="rate one"><button class="btn primary" data-act="flip">${ic("eye")}${t("cards.show")}</button></div>`}</div>`
      : `<div class="card empty">${illo("done")}<h3>${t("cards.doneT")}</h3><p>${t("cards.doneB")}</p></div>`}`;
}

/* ── CV ────────────────────────────────────────────────────────────────── */
function cvView() {
  const done = spec().courses.filter((c) => doneSet().has(c));
  return `<div class="page-h no-print"><div><h1>${t("cv.title")}</h1><p>${t("cv.sub")}</p></div><button class="btn primary" data-act="print">${ic("download")}${t("cv.print")}</button></div>
    <article class="cv-paper">
      <header><div><h1>${esc(S.name)}</h1><p>${esc(S.headline || `${specName()} · ${levelName()}`)}</p><p class="muted">${esc(L(D.university))} · ${esc(L(D.faculty))}</p></div>${trust("demo")}</header>
      <section><h2>${t("cv.edu")}</h2><div class="cv-row"><b>${esc(specName())}</b><span>${esc(L(D.university))} · ${levelName()}</span></div></section>
      ${S.bio ? `<section><h2>${t("me.about")}</h2><p>${esc(S.bio)}</p></section>` : ""}
      <section><h2>${t("cv.ach")}</h2>${S.ach.length ? S.ach.map((a) => `<div class="cv-row"><b>${esc(L(a.title))}</b><span>${esc(t("comp.kinds." + a.kind))}${a.org ? " · " + esc(L(a.org)) : ""}${a.year ? " · " + a.year : ""} · ${t("trust.self")}</span></div>`).join("") : `<p class="muted">${t("cv.none")}</p>`}</section>
      ${S.privacy.courses ? `<section><h2>${t("cv.courses")}</h2><p class="cv-courses">${done.map((c) => esc(cname(c))).join(" · ")}</p></section>` : ""}
      ${cvSkills()}
      <footer>${t("cv.self")} ${t("demoBanner")}</footer>
    </article>`;
}

/* ── study rooms with a shared focus timer ─────────────────────────────── */
const TIMER = { mode: "focus", left: 25 * 60, running: false, end: 0 }; let TICK = null;
const roomsAll = () => [...S.rooms, ...D.rooms];
const roomTitle = (r) => L(r.title);
const tleft = () => (TIMER.running ? Math.max(0, Math.round((TIMER.end - Date.now()) / 1000)) : TIMER.left);
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
function tick() {
  const s = tleft(), el = document.getElementById("timer");
  if (el) el.textContent = mmss(s);
  const ring = document.getElementById("timer-ring"); if (ring) ring.style.setProperty("--p", 1 - s / (TIMER.mode === "focus" ? 1500 : 300));
  if (TIMER.running && s <= 0) {
    const wasFocus = TIMER.mode === "focus";
    TIMER.mode = wasFocus ? "break" : "focus"; TIMER.left = wasFocus ? 300 : 1500; TIMER.running = false; clearInterval(TICK); TICK = null;
    if (wasFocus) markDay("room");
    toast(wasFocus ? t("rooms.doneFocus") : t("rooms.doneBreak")); sound("bell"); haptic(40); render();
  }
}
function roomsView() {
  const list = roomsAll();
  return `<div class="page-h"><div><h1>${t("rooms.title")}</h1><p>${t("rooms.sub")}</p></div><button class="btn primary" data-act="newroom">${ic("plus")}${t("rooms.create")}</button></div>
    <p class="note" style="margin-bottom:14px">${ic("info")}<span>${t("feed.demoNote")}</span></p>
    <div class="grid g-2" style="margin-bottom:16px">${groupChallenge()}${silentHall()}</div>
    ${list.length ? `<div class="cgrid">${list.map((r) => `<a class="card room" href="#r-${r.id}"><div class="card-h"><span class="tag code ltr">${r.course}</span>${r.live ? `<span class="tag live">${ic("radio")}${t("rooms.live")}</span>` : `<span class="muted small">${t("rooms.at", { t: r.at })}</span>`}</div><b>${esc(roomTitle(r))}</b><small class="muted">${esc(cname(r.course))}</small>
      <div class="stack">${r.members.slice(0, 4).map((m) => av(m, "sm")).join("")}<span class="muted small">${t("rooms.members", { n: r.members.length })}</span></div></a>`).join("")}</div>` : `<div class="card empty">${illo("chat")}<p>${t("rooms.empty")}</p></div>`}`;
}
function roomView(id) {
  const r = roomsAll().find((x) => x.id === id), s = tleft(), msgs = S.roomMsgs[id] || [];
  const people = [...new Set([...r.members, ME])];
  return `<a class="crumb" href="#rooms">${ic(ar() ? "arrow-right" : "arrow-left")}${t("rooms.title")}</a>
    <div class="page-h"><div><div class="m" style="display:flex;gap:6px;margin-bottom:6px"><span class="tag code ltr">${r.course}</span>${r.live ? `<span class="tag live">${t("rooms.live")}</span>` : ""}</div><h1>${esc(roomTitle(r))}</h1><p>${esc(cname(r.course))}</p></div><a class="btn" href="#rooms">${ic("log-out")}${t("rooms.leave")}</a></div>
    <div class="grid g-dash">
      <section class="card timer-card"><div class="seg" role="group"><button data-act="tmode" data-arg="focus" aria-pressed="${TIMER.mode === "focus"}">${t("rooms.focus")}</button><button data-act="tmode" data-arg="break" aria-pressed="${TIMER.mode === "break"}">${t("rooms.brk")}</button></div>
        <div class="tring" id="timer-ring" style="--p:${1 - s / (TIMER.mode === "focus" ? 1500 : 300)}"><span id="timer" class="ltr" aria-live="off">${mmss(s)}</span></div>
        <div class="row-btns" style="justify-content:center"><button class="btn primary" data-act="tgo">${ic(TIMER.running ? "pause" : "play")}${TIMER.running ? t("rooms.pause") : t("rooms.start")}</button><button class="btn" data-act="treset">${ic("rotate-ccw")}${t("rooms.reset")}</button></div>
        <div class="people">${people.map((m) => `<span class="pp">${av(m)}<small>${esc(m === ME ? t("post.you") : pname(m).split(" ").slice(0, 2).join(" "))}</small></span>`).join("")}</div>
        <button class="btn" disabled aria-describedby="voice-n">${ic("mic-off")}${t("rooms.voice")}</button><p class="muted small" id="voice-n">${t("rooms.voiceNote")}</p>${ambientRow()}</section>
      <section class="card room-chat"><h2 class="mb">${t("rooms.chat")}</h2><div class="th-b" id="thread">${msgs.length ? msgs.map((m) => `<div class="bm me"><div><div class="bub">${esc(m.text)}</div><small>${ago(hoursAgo(m))} · ${t("msg.local")}</small></div></div>`).join("") : `<p class="muted small">${t("msg.none")}</p>`}</div>
        <form class="composer" data-form="roommsg" data-arg="${id}"><label class="sr" for="rm-in">${t("rooms.ph")}</label><textarea id="rm-in" rows="1" maxlength="500" placeholder="${esc(t("rooms.ph"))}"></textarea><button class="btn primary icon" type="submit" aria-label="${esc(t("msg.send"))}">${ic("send-horizontal")}</button></form></section>
    </div>`;
}

/* ── study partners ────────────────────────────────────────────────────── */
const slotLabel = (s) => `${t("partners.days")[+s[0]]} ${t("partners.parts." + s[1])}`;
function partnersView() {
  const pt = S.partner, cs = current().length ? current() : spec().courses;
  if (!pt.course || !inPlan(pt.course)) pt.course = cs[0];
  const head = `<div class="page-h"><div><h1>${t("partners.title")}</h1><p>${t("partners.sub")}</p></div>${pt.on ? `<button class="btn" data-act="ptoff">${ic("eye-off")}${t("partners.stop")}</button>` : ""}</div>`;
  if (!pt.on) return head + `<section class="card empty">${illo("chat")}<h3>${t("partners.off")}</h3><p style="max-width:460px">${t("partners.offB")}</p><button class="btn primary" data-act="pton">${ic("check")}${t("partners.on")}</button></section>`;
  const matches = Object.entries(D.avail).filter(([, a]) => a.courses.includes(pt.course)).map(([id, a]) => [id, a.slots.filter((s) => pt.slots.includes(s))]).filter(([, sh]) => sh.length);
  return head + `<div class="grid g-dash">
    <section class="card"><label class="lab" for="pt-course">${t("partners.course")}</label><select class="input" id="pt-course" data-pt="course" style="margin:8px 0 18px">${cs.map((c) => `<option value="${c}" ${pt.course === c ? "selected" : ""}>${c} · ${esc(cname(c))}</option>`).join("")}</select>
      <span class="lab">${t("partners.slots")}</span><div class="slots" role="group">${[0, 1, 2, 3, 4].map((d) => `<div class="sday"><small>${t("partners.days")[d]}</small>${["m", "a", "e"].map((p) => `<button class="slot" data-act="ptslot" data-arg="${d}${p}" aria-pressed="${pt.slots.includes(d + p)}" aria-label="${esc(slotLabel(d + p))}">${t("partners.parts." + p)}</button>`).join("")}</div>`).join("")}</div>
      <p class="note" style="margin-top:12px">${ic("shield-check")}<span>${t("partners.offB")}</span></p></section>
    <section><h2 class="mb">${t("partners.matches")}</h2>${matches.length ? `<div class="list">${matches.map(([id, sh]) => `<div class="card match">${av(id)}<div class="grow"><a href="#u-${id}"><b>${esc(pname(id))}</b></a><small class="muted">${esc(L(D.people[id].title))}</small><div class="chips" style="margin-top:6px">${sh.map((s) => `<span class="tag ok">${esc(slotLabel(s))}</span>`).join("")}</div></div>${canMessage(id) ? `<button class="btn sm primary" data-act="dm" data-arg="${id}">${ic("message-circle")}${t("partners.msg")}</button>` : ""}</div>`).join("")}</div>` : `<div class="card empty">${illo("search")}<p>${t("partners.none")}</p></div>`}</section></div>`;
}

/* ── marketplace ───────────────────────────────────────────────────────── */
let MKF = "all";
const listingsAll = () => [...S.listings, ...D.listings].filter((l) => !S.removedL.includes(l.id));
const kindIcon = { book: "book-open", notes: "notebook-pen", tools: "calculator" };
function marketView() {
  const f = { all: () => true, book: (l) => l.kind === "book", notes: (l) => l.kind === "notes", tools: (l) => l.kind === "tools", free: (l) => !l.price };
  const list = listingsAll().filter(f[MKF]);
  return `<div class="page-h"><div><h1>${t("market.title")}</h1><p>${t("market.sub")}</p></div><button class="btn primary" data-act="sell">${ic("plus")}${t("market.sell")}</button></div>
    <div class="callout info" style="margin-bottom:14px">${ic("shield-check")}<span>${t("market.safety")}</span></div>
    <div class="filters scroll" role="group" style="margin-bottom:14px">${["all", "book", "notes", "tools", "free"].map((k) => `<button class="chip" data-act="mkf" data-arg="${k}" aria-pressed="${MKF === k}">${t("market." + k)}</button>`).join("")}</div>
    ${list.length ? `<div class="cgrid">${list.map((l) => { const mine = l.by === ME, sold = S.sold[l.id]; return `<article class="card listing ${sold ? "sold" : ""}"><div class="lst-ic">${ic(kindIcon[l.kind])}${sold ? `<span class="tag">${t("market.soldL")}</span>` : ""}</div>
      <b>${esc(L(l.title))}</b><div class="chips">${l.course ? `<span class="tag code ltr">${l.course}</span>` : ""}<span class="tag">${t("market.conds." + l.cond)}</span></div>
      <p class="price">${l.price ? t("market.jod", { n: l.price }) : t("market.priceFree")}</p>
      <div class="seller">${av(l.by, "sm")}<span class="grow"><b>${esc(pname(l.by))}</b><small class="muted">${ago(hoursAgo(l))}</small></span></div>
      <div class="row-btns">${mine ? `<button class="btn sm" data-act="soldtog" data-arg="${l.id}">${ic("check")}${t("market.sold")}</button><button class="btn sm ghost" data-act="rmlist" data-arg="${l.id}">${ic("trash-2")}${t("market.remove")}</button>` : `<button class="btn sm primary" data-act="contact" data-arg="${l.id}" ${sold ? "disabled" : ""}>${ic("message-circle")}${t("market.contact")}</button>`}</div></article>`; }).join("")}</div>` : `<div class="card empty"><p>${t("feed.empty")}</p></div>`}`;
}

/* ── events ────────────────────────────────────────────────────────────── */
let EVF = "up";
function eventsView() {
  const list = D.events.filter((e) => EVF === "up" || S.going[e.id]).sort((a, b) => a.inDays - b.inDays);
  return `<div class="page-h"><div><h1>${t("events.title")}</h1><p>${t("events.sub")}</p></div></div>
    <div class="filters" role="group" style="margin-bottom:14px"><button class="chip" data-act="evf" data-arg="up" aria-pressed="${EVF === "up"}">${t("events.upcoming")}</button><button class="chip" data-act="evf" data-arg="going" aria-pressed="${EVF === "going"}">${t("events.going")}</button></div>
    ${list.length ? `<div class="list">${list.map((e) => { const d = dateAt(e.inDays, e.at); return `<article class="card event"><div class="ev-date"><small>${fmtDate(d, { month: "short" })}</small><b>${d.getDate()}</b><small>${fmtDate(d, { weekday: "short" })}</small></div>
      <div class="grow"><div class="ph-n"><span class="cic sm k-interest">${ic(e.icon)}</span><b>${esc(L(e.title))}</b></div><small class="muted">${esc(L(e.org))} · ${esc(L(e.place))} · <span class="ltr">${e.at}–${e.end}</span></small>
        <small class="muted">${t("events.goingN", { n: e.going + (S.going[e.id] ? 1 : 0) })}</small>
        <div class="row-btns" style="margin-top:10px"><button class="btn sm ${S.going[e.id] ? "primary" : ""}" data-act="going" data-arg="${e.id}" aria-pressed="${!!S.going[e.id]}">${ic(S.going[e.id] ? "check" : "calendar-plus")}${t("events.going")}</button>
          <button class="btn sm" data-act="remind" data-arg="${e.id}" aria-pressed="${!!S.remind[e.id]}" ${S.remind[e.id] ? "disabled" : ""}>${ic("bell-ring")}${S.remind[e.id] ? t("events.reminded") : t("events.remind")}</button>
          <button class="btn sm ghost" data-act="ics" data-arg="${e.id}">${ic("download")}${t("events.ics")}</button></div></div></article>`; }).join("")}</div>` : `<div class="card empty">${illo("empty")}<p>${t("events.none")}</p></div>`}
    <p class="note" style="margin-top:14px">${ic("info")}<span>${t("feed.demoNote")}</span></p>`;
}
function icsFor(e) {
  const f = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}T${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}00`;
  const clean = (s) => String(s).replace(/[\n,;]/g, " ");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//UNYDE demo//EN", "BEGIN:VEVENT", `UID:${e.id}@unyde.demo`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(dateAt(e.inDays, e.at))}`, `DTEND:${f(dateAt(e.inDays, e.end))}`, `SUMMARY:${clean(L(e.title))}`, `LOCATION:${clean(L(e.place))}`, "DESCRIPTION:UNYDE demo event", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}

/* ── projects ──────────────────────────────────────────────────────────── */
let PJ = null;
const projectsAll = () => [...S.projects, ...D.projects];
function tasksOf(pj) {
  const ov = (S.projTasks[pj.id] ??= { cols: {}, added: [], removed: [] });
  return [...(pj.tasks || []).filter((x) => !ov.removed.includes(x.id)), ...ov.added.filter((x) => !ov.removed.includes(x.id))].map((x) => ({ ...x, col: ov.cols[x.id] ?? x.col }));
}
function projectsView() {
  const list = projectsAll(), pj = list.find((p) => p.id === PJ) || list[0];
  const cols = ["todo", "doing", "done"], tasks = tasksOf(pj);
  const fwd = ar() ? "arrow-left" : "arrow-right", back = ar() ? "arrow-right" : "arrow-left";
  return `<div class="page-h"><div><h1>${t("projects.title")}</h1><p>${t("projects.sub")}</p></div><button class="btn" data-act="newproj">${ic("plus")}${t("projects.new")}</button></div>
    ${list.length > 1 ? `<div class="filters scroll" style="margin-bottom:14px">${list.map((p) => `<button class="chip" data-act="pjsel" data-arg="${p.id}" aria-pressed="${p.id === pj.id}">${esc(L(p.name))}</button>`).join("")}</div>` : ""}
    <section class="card pj-h"><div class="grow"><div class="chips"><span class="tag code ltr">${pj.course}</span>${pj.inDays ? `<span class="tag">${ic("calendar")}${t("projects.deadline")}: ${fmtDate(dateAt(pj.inDays), { day: "numeric", month: "short" })}</span>` : ""}</div><h2 style="margin-top:8px">${esc(L(pj.name))}</h2></div>
      <div class="stack">${pj.members.map((m) => av(m, "sm")).join("")}</div></section>
    <form class="card task-form" data-form="task" data-arg="${pj.id}"><label class="sr" for="tk-text">${t("projects.task")}</label><input class="input" id="tk-text" maxlength="120" placeholder="${esc(t("projects.taskPh"))}">
      <label class="sr" for="tk-who">${t("projects.who")}</label><select class="input" id="tk-who">${pj.members.map((m) => `<option value="${m}">${esc(m === ME ? t("post.you") : pname(m))}</option>`).join("")}</select>
      <button class="btn primary" type="submit">${ic("plus")}${t("projects.add")}</button></form>
    <div class="kanban">${cols.map((col, ci) => `<section class="kcol"><h3>${t("projects." + col)} <span class="muted small">${tasks.filter((x) => x.col === col).length}</span></h3>
      ${tasks.filter((x) => x.col === col).map((x) => `<div class="kcard ${col}"><p>${esc(x.text ?? L(x))}</p><div class="kmeta">${av(x.who, "sm")}${x.inDays != null ? `<small class="muted">${fmtDate(dateAt(x.inDays), { day: "numeric", month: "short" })}</small>` : ""}<span class="grow"></span>
        ${ci > 0 ? `<button class="btn icon sm ghost" data-act="tmove" data-arg="${pj.id}|${x.id}|${cols[ci - 1]}" aria-label="${esc(t("projects.moveL"))}">${ic(back)}</button>` : ""}${ci < 2 ? `<button class="btn icon sm ghost" data-act="tmove" data-arg="${pj.id}|${x.id}|${cols[ci + 1]}" aria-label="${esc(t("projects.moveR"))}">${ic(fwd)}</button>` : ""}<button class="btn icon sm ghost" data-act="tdel" data-arg="${pj.id}|${x.id}" aria-label="${esc(t("projects.del"))}">${ic("x")}</button></div></div>`).join("")}</section>`).join("")}</div>
    ${pj.files ? `<section class="card" style="margin-top:16px"><h3 class="mb">${t("projects.files")}</h3><ul class="checks">${pj.files.map((f) => `<li>${ic("file-text")}${esc(L(f))} ${trust("demo")}</li>`).join("")}</ul></section>` : ""}`;
}

/* ── university dashboard (aggregates only) ────────────────────────────── */
function uniView() {
  const qs = allPosts().filter((p) => p.type === "question"), week = qs.filter((p) => hoursAgo(p) < 168);
  const ans = qs.filter((p) => acceptedOf(p) || commentsOf(p).some((c) => person(c.by).role === "prof")).length;
  const score = Object.keys(C).map((c) => [c, (D.topicCounts[c] || []).reduce((a, b) => a + b, 0) + allPosts().filter((p) => p.course === c && p.type === "question").length * 5]).filter(([, n]) => n >= 5).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const max = Math.max(...score.map(([, n]) => n), 1), fmax = Math.max(...D.facultyActivity.map((f) => f.n));
  return `<div class="page-h"><div><h1>${t("uni.title")}</h1><p>${esc(L(D.university))}</p></div>${trust("demo")}</div>
    <div class="callout info" style="margin-bottom:16px">${ic("shield-check")}<span>${t("uni.sub")}</span></div>
    <div class="grid g-stats">${[["students", "1240", "users-round"], ["comms", D.communities.length + Object.keys(C).length, "layout-grid"], ["qs", week.length, "circle-help"], ["answered", qs.length ? Math.round((ans / qs.length) * 100) + "%" : "—", "check-circle-2"]].map(([k, v, i]) => `<div class="card stat"><span class="stat-ic">${ic(i)}</span><b>${v}</b><span class="lab">${t("uni." + k)}</span></div>`).join("")}</div>
    <div class="grid g-2" style="margin-top:16px">
      <section class="card"><h2 class="mb">${t("uni.hardest")}</h2>${score.map(([c, n]) => `<div class="tb"><span><span class="ltr">${c}</span> · ${esc(cname(c))}</span><small>${n}</small><div class="bar"><i style="width:${(n / max) * 100}%"></i></div></div>`).join("")}</section>
      <section class="card"><h2 class="mb">${t("uni.byFac")}</h2>${D.facultyActivity.map((f) => `<div class="tb"><span>${esc(L(f))}</span><small>${f.n}</small><div class="bar"><i style="width:${(f.n / fmax) * 100}%"></i></div></div>`).join("")}
        <div class="switch" style="margin-top:8px"><span>${t("uni.reports")}</span><b>${S.reported.length}</b></div></section>
    </div>`;
}

/* ── more hub & home tools ─────────────────────────────────────────────── */
function toolTiles(keys) {
  const meta = { timetable: ["calendar-range", "tt.tile"], journey: ["map", "jr.tile"], recap: ["film", "recap.tile"], badges: ["award", "badge.tile"], skills: ["compass", "skills.tile"], mentors: ["hand-helping", "mentor.tile"], offline: ["cloud-download", "off.tile"], trust: ["badge-check", "trustc.tile"], path: ["route", "path.sub"], cards: ["layers", "cards.sub"], rooms: ["timer", "rooms.sub"], partners: ["users-round", "partners.sub"], projects: ["kanban-square", "projects.sub"], events: ["calendar-days", "events.sub"], market: ["shopping-bag", "market.sub"], cv: ["file-user", "cv.sub"], community: ["users-round", "comm.sub"], plan: ["git-fork", "plan.sample"], privacy: ["shield-check", "priv.sub"], prefs: ["settings", "set.roleB"] };
  const live = { cards: () => cardQueue("all").queue.length, rooms: () => roomsAll().filter((r) => r.live).length, events: () => D.events.filter((e) => e.inDays <= 3).length };
  return keys.map((k) => `<a class="tool" href="#${k}"><span class="tool-ic">${ic(meta[k][0])}</span><b>${t("nav." + navKey(k))}</b><small>${t(meta[k][1])}</small>${live[k] && live[k]() ? `<span class="cnt">${live[k]()}</span>` : ""}</a>`).join("");
}
function moreView() {
  const study = ["timetable", "path", "cards", "rooms", "partners", "projects", "cv", "offline"], growth = ["journey", "recap", "badges", "skills", "mentors"], campus = S.focus ? [] : ["community", "events", "market"], me = ["privacy", "trust", "prefs"];
  return `<div class="page-h"><div><h1>${t("more.title")}</h1><p>${t("more.sub")}</p></div></div>
    <h2 class="mb">${t("navg.study")}</h2><div class="tools">${toolTiles(study)}</div>
    <h2 class="mb" style="margin-top:20px">${t("navg.growth")}</h2><div class="tools">${toolTiles(growth)}</div>
    ${campus.length ? `<h2 class="mb" style="margin-top:20px">${t("navg.campus")}</h2><div class="tools">${toolTiles(campus)}</div>` : ""}
    <h2 class="mb" style="margin-top:20px">${t("navg.me")}</h2><div class="tools">${toolTiles(me)}</div>`;
}
const skeleton = () => `<div class="feed" aria-hidden="true">${[1, 2, 3].map(() => `<div class="post skel"><div class="ph"><span class="sk av"></span><div class="ph-t"><span class="sk l1"></span><span class="sk l2"></span></div></div><span class="sk l3"></span><span class="sk l4"></span><span class="sk l5"></span></div>`).join("")}</div>`;

/* ── extra modals: moderation, quick actions, room, sell, project, poll ── */
function extraModal(k) {
  if (k === "mod") {
    const leak = MODAL.k === "leak";
    return dialog("md", t(leak ? "mod.leakT" : "mod.phoneT"), `<p>${t(leak ? "mod.leakB" : "mod.phoneB")}</p>`, leak ? `<button class="btn primary" data-act="modedit">${t("mod.ok")}</button>` : `<button class="btn" data-act="modany">${t("mod.anyway")}</button><button class="btn primary" data-act="modedit">${ic("pencil")}${t("mod.edit")}</button>`);
  }
  if (k === "cmd") return cmdModal();
  if (k === "homecfg") return homeCfgModal();
  if (k === "keys") return keysModal();
  if (k === "n2c") return notesModal();
  if (k === "quick") {
    const c = MODAL.code;
    return `<div class="modal" data-act="closemodal"><div class="sheet sm" role="dialog" aria-modal="true" aria-labelledby="qk-t" data-stop="1"><div class="sheet-h"><span class="chead-ic sm">${ic("book-open")}</span><div class="grow"><b id="qk-t">${esc(cname(c))}</b><small class="ltr">${c}</small></div><button class="btn icon ghost" data-act="closemodal" aria-label="${esc(t("course.close"))}">${ic("x")}</button></div>
      <div class="sheet-b plain quick">${[["", "sparkles", "course.ai"], ["-community", "users-round", "course.community"], ["-materials", "folder-open", "course.materials"], ["-practice", "target", "course.practice"], ["-exam", "alarm-clock", "exam.tab"]].map(([s, i, l]) => `<a class="row" href="#course-${lc(c)}${s}">${ic(i)}<span class="tx"><b>${t(l)}</b></span></a>`).join("")}</div></div></div>`;
  }
  const form = (id, title, body, submit) => `<div class="modal" data-act="closemodal"><form class="sheet md" role="dialog" aria-modal="true" aria-labelledby="${id}-t" data-stop="1" data-form="${id}"><div class="sheet-h"><div class="grow"><b id="${id}-t">${title}</b></div><button type="button" class="btn icon ghost" data-act="closemodal" aria-label="${esc(t("course.close"))}">${ic("x")}</button></div><div class="sheet-b plain comp">${body}${MODAL.err ? `<p class="ferr" role="alert">${ic("alert-circle")}${MODAL.err}</p>` : ""}</div><div class="sheet-f end"><button type="button" class="btn" data-act="closemodal">${t("comp.cancel")}</button><button class="btn primary" type="submit">${submit}</button></div></form></div>`;
  const courseOpts = (list, sel) => list.map((c) => `<option value="${c}" ${sel === c ? "selected" : ""}>${c} · ${esc(cname(c))}</option>`).join("");
  if (k === "room") return form("room", t("rooms.create"), `<div class="form"><label class="full" for="rm-topic">${t("rooms.topic")}<input class="input" id="rm-topic" name="topic" maxlength="80" required></label><label for="rm-course">${t("comp.course")}<select class="input" id="rm-course" name="course">${courseOpts(current().length ? current() : spec().courses)}</select></label><label for="rm-time">${t("rooms.time")}<input class="input ltr" id="rm-time" name="time" type="time" value="${String(new Date().getHours()).padStart(2, "0")}:00"></label></div>`, ic("door-open") + t("rooms.open"));
  if (k === "sell") return form("sell", t("market.sell"), `<div class="form"><label class="full" for="sl-title">${t("market.item")}<input class="input" id="sl-title" name="title" maxlength="80"></label>
      <label for="sl-kind">${t("market.kind")}<select class="input" id="sl-kind" name="kind">${["book", "notes", "tools"].map((x) => `<option value="${x}">${t("market." + x)}</option>`).join("")}</select></label>
      <label for="sl-course">${t("comp.course")}<select class="input" id="sl-course" name="course"><option value="">${t("comp.noCourse")}</option>${courseOpts(spec().courses)}</select></label>
      <label for="sl-price">${t("market.price")}<input class="input ltr" id="sl-price" name="price" type="number" min="0" max="200" step="0.5" value="0"></label>
      <label for="sl-cond">${t("market.cond")}<select class="input" id="sl-cond" name="cond">${["new", "good", "used"].map((x) => `<option value="${x}">${t("market.conds." + x)}</option>`).join("")}</select></label>
      <label class="check full"><input type="checkbox" name="own"><span>${t("market.own")}</span></label></div><p class="note">${ic("shield-check")}<span>${t("market.safety")}</span></p>`, ic("plus") + t("comp.publish"));
  if (k === "proj") return form("proj", t("projects.new"), `<div class="form"><label class="full" for="pj-name">${t("projects.name")}<input class="input" id="pj-name" name="name" maxlength="80" required></label><label class="full" for="pj-course">${t("comp.course")}<select class="input" id="pj-course" name="course">${courseOpts(spec().courses)}</select></label></div>`, ic("plus") + t("projects.add"));
  if (k === "poll") return form("poll", t("poll.new"), `<div class="form"><label class="full" for="pl-q">${t("poll.q")}<input class="input" id="pl-q" name="q" maxlength="140"></label>${[1, 2, 3, 4].map((n) => `<label for="pl-o${n}">${t("poll.opt", { n })}<input class="input" id="pl-o${n}" name="o${n}" maxlength="60"></label>`).join("")}<label class="full" for="pl-c">${t("comp.course")}<select class="input" id="pl-c" name="course">${courseOpts(PROFC)}</select></label></div><p class="note">${ic("eye-off")}<span>${t("poll.anon")}</span></p>`, ic("bar-chart-3") + t("poll.create"));
  return "";
}

/* ── polls & FAQ inside posts and courses ──────────────────────────────── */
function pollHTML(p) {
  const mine = S.votes[p.id], show = mine != null || S.role !== "student";
  const votes = p.votes.map((v, i) => v + (mine === i ? 1 : 0)), total = votes.reduce((a, b) => a + b, 0) || 1;
  return `<div class="poll">${p.options.map((o, i) => show
    ? `<div class="pollr ${mine === i ? "me" : ""}"><span class="pb" style="width:${(votes[i] / total) * 100}%"></span><span class="pt">${mine === i ? ic("check") : ""}${esc(L(o))}</span><b>${Math.round((votes[i] / total) * 100)}%</b></div>`
    : `<button class="pollb" data-act="vote" data-arg="${p.id}|${i}">${esc(L(o))}</button>`).join("")}
    <small class="muted">${ic("eye-off")} ${t("poll.anon")} · ${t("poll.votes", { n: votes.reduce((a, b) => a + b, 0) })}</small></div>`;
}
function bestAnswer(p) { const cs = commentsOf(p), acc = acceptedOf(p); return cs.find((c) => c.id === acc) || cs.find((c) => person(c.by).role === "prof") || cs[0]; }
function faqBlock(code) {
  const items = S.faq.map(postById).filter((p) => p && p.course === code);
  if (!items.length) return "";
  return `<section class="card faq"><h3 class="mb">${ic("book-marked")} ${t("faq.title")}</h3>${items.map((p) => { const a = bestAnswer(p); return `<details><summary>${esc(ptext(p))}</summary>${a ? `<p>${esc(a.text ?? L(a))}</p><small class="muted">${esc(pname(a.by))} ${person(a.by).role === "prof" ? trust("prof") : ""}</small>` : ""}</details>`; }).join("")}</section>`;
}

/* ── v3 actions ────────────────────────────────────────────────────────── */
let DEFERRED = null;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); DEFERRED = e; });
addEventListener("online", () => render()); addEventListener("offline", () => render());
function act2(a, arg, c, x, y, e) {
  if (act6(a, arg, c, x) || act5(a, arg, c, x) || act3(a, arg, c, x)) return;
  switch (a) {
    case "onbspec": S.spec = arg; Z.key = ""; save(); render(); break;
    case "onbyear": S.year = +arg; save(); render(); break;
    case "onbgo": ONB = Math.min(3, Math.max(1, ONB + +arg)); render(); scrollTo(0, 0); break;
    case "onbskip": S.onboarded = true; ONB = 1; save(); location.hash = "home"; SKEL = true; render(); setTimeout(() => { SKEL = false; if (parse().v === "home") render(); }, 550); break;
    case "focus": S.focus = !S.focus; save(); render(); toast(S.focus ? t("focus.on") : t("focus.toggle") + " ✓"); break;
    case "cmd": openCmd(); break;
    case "cmdask": DRAFT[c] = x; CHAT[c] = null; MODAL = null; go("course-" + lc(c)); setTimeout(() => document.getElementById("composer")?.focus(), 60); break;
    case "pathmax": PATH.max = +arg; PATH.skip = ""; render(); break;
    case "pathadopt": S.nextSem = pickSem(doneSet(), PATH.max).out; save(); render(); toast(t("path.adopted")); break;
    case "exampr": P[arg] = { step: "setup", chs: [], d: "any", type: "any", n: 10 }; startPractice(arg); go(`course-${lc(arg)}-practice`); break;
    case "cardsfor": CARDF = arg; FLIP = false; go("cards"); break;
    case "cardf": CARDF = arg; FLIP = false; render(); break;
    case "flip": FLIP = !FLIP; render(); break;
    case "rate": rateCard(c, x); break;
    case "repeatpr": P[c] = { step: "setup", chs: [+x], d: "any", type: "any", n: 5 }; startPractice(c); go(`course-${lc(c)}-practice`); break;
    case "askcomm": openCompose("question", lc(c), c); COMP.text = x; render(); break;
    case "print": print(); break;
    case "newroom": MODAL = { kind: "room" }; render(); setTimeout(() => document.getElementById("rm-topic")?.focus(), 30); break;
    case "tgo": if (TIMER.running) { TIMER.left = tleft(); TIMER.running = false; clearInterval(TICK); TICK = null; } else { TIMER.end = Date.now() + TIMER.left * 1000; TIMER.running = true; TICK = setInterval(tick, 500); } render(); break;
    case "treset": TIMER.running = false; clearInterval(TICK); TICK = null; TIMER.left = TIMER.mode === "focus" ? 1500 : 300; render(); break;
    case "tmode": TIMER.mode = arg; TIMER.running = false; clearInterval(TICK); TICK = null; TIMER.left = arg === "focus" ? 1500 : 300; render(); break;
    case "pton": S.partner.on = true; save(); render(); break;
    case "ptoff": S.partner.on = false; save(); render(); break;
    case "ptslot": S.partner.slots = S.partner.slots.includes(arg) ? S.partner.slots.filter((s) => s !== arg) : [...S.partner.slots, arg]; save(); render(); break;
    case "mkf": MKF = arg; render(); break;
    case "sell": MODAL = { kind: "sell" }; render(); setTimeout(() => document.getElementById("sl-title")?.focus(), 30); break;
    case "soldtog": S.sold[arg] = !S.sold[arg]; save(); render(); break;
    case "rmlist": S.removedL.push(arg); S.listings = S.listings.filter((l) => l.id !== arg); save(); render(); break;
    case "contact": { const l = listingsAll().find((q) => q.id === arg); const cid = (D.convos.find((q) => q.with === l.by) || S.newConvs.find((q) => q.with === l.by) || { id: "d-" + l.by }).id; DMDRAFT[cid] = (ar() ? "مرحباً، هل ما زال «" + L(l.title) + "» متاحاً؟" : "Hi! Is “" + L(l.title) + "” still available?"); startConv(l.by); break; }
    case "evf": EVF = arg; render(); break;
    case "going": S.going[arg] = !S.going[arg]; save(); render(); break;
    case "remind": { const ev = D.events.find((q) => q.id === arg); S.remind[arg] = true; S.localNotifs.unshift({ id: "ln-" + arg, icon: "bell-ring", ev: arg, ts: Date.now(), en: t("events.remindNote", { e: ev.title.en }, "en"), ar: t("events.remindNote", { e: ev.title.ar }, "ar") }); save(); render(); toast(t("events.reminded")); break; }
    case "ics": { const ev = D.events.find((q) => q.id === arg); download(`unyde-${ev.id}.ics`, "text/calendar", icsFor(ev)); break; }
    case "pjsel": PJ = arg; render(); break;
    case "newproj": MODAL = { kind: "proj" }; render(); setTimeout(() => document.getElementById("pj-name")?.focus(), 30); break;
    case "tmove": { const ov = S.projTasks[c]; ov.cols[x] = y; save(); render(); break; }
    case "tdel": S.projTasks[c].removed.push(x); save(); render(); break;
    case "vote": S.votes[c] = +x; save(); render(); break;
    case "newpoll": MODAL = { kind: "poll" }; render(); setTimeout(() => document.getElementById("pl-q")?.focus(), 30); break;
    case "faq": S.faq = S.faq.includes(arg) ? S.faq.filter((f) => f !== arg) : [...S.faq, arg]; MENU = null; save(); render(); toast(S.faq.includes(arg) ? t("faq.added") : t("faq.rm")); break;
    case "modedit": MODAL = MODAL.prev; PENDING = null; render(); break;
    case "modany": { const fn = PENDING; PENDING = null; MODAL = MODAL.prev; fn?.(); break; }
    case "install": if (DEFERRED) { DEFERRED.prompt(); DEFERRED = null; } else toast(t("pwa.manual")); break;
    case "notifperm":
      try { if (!("Notification" in window)) throw 0; Notification.requestPermission().then((p) => { if (p === "granted") { try { new Notification("UNYDE", { body: t("pwa.notifOk") }); } catch {} toast(t("pwa.notifOk")); } else toast(t("pwa.notifNo")); }).catch(() => toast(t("pwa.notifNo"))); } catch { toast(t("pwa.notifNo")); }
      break;
  }
}
// re-render after a validation error without losing what the person typed
function renderKeep(f) {
  const kind = f.dataset.form, vals = [...f.elements].filter((el) => el.name).map((el) => [el.name, el.type === "checkbox" ? el.checked : el.value]);
  render();
  const nf = document.querySelector(`[data-form="${kind}"]`); if (!nf) return;
  for (const [n, v] of vals) { const el = nf.elements[n]; if (!el) continue; if (el.type === "checkbox") el.checked = v; else el.value = v; }
}
function form2(kind, f) {
  const fd = new FormData(f), val = (k) => String(fd.get(k) || "").trim();
  if (kind === "tip") {
    const text = val("tip"), c = f.dataset.arg; if (!text) return;
    if (PROFRE.test(text)) { TIPERR = c; render(); const n = document.getElementById("tip-in"); if (n) { n.value = text; n.focus(); } return; }
    guard(text, () => { TIPERR = null; S.tips.unshift({ c, text, pending: true, ts: Date.now() }); save(); render(); toast(t("tips.done")); });
  }
  if (kind === "room") {
    const topic = val("topic"); if (!topic) return;
    guard(topic, () => { const id = "ur" + Date.now(); S.rooms.unshift({ id, course: val("course"), host: ME, at: val("time") || "20:00", live: true, members: [ME], title: topic }); MODAL = null; save(); go("r-" + id); });
  }
  if (kind === "roommsg") {
    const ta = f.querySelector("textarea"), text = ta.value.trim(); if (!text) return;
    guard(text, () => { (S.roomMsgs[f.dataset.arg] ??= []).push({ ts: Date.now(), text }); save(); render(); document.getElementById("rm-in")?.focus(); });
  }
  if (kind === "sell") {
    const title = val("title");
    if (!title) { MODAL.err = t("market.titleErr"); renderKeep(f); return; }
    if (val("kind") === "notes" && !fd.get("own")) { MODAL.err = t("market.ownErr"); renderKeep(f); return; }
    guard(title, () => { S.listings.unshift({ id: "ul" + Date.now(), by: ME, ts: Date.now(), kind: val("kind"), course: val("course"), price: Math.max(0, +val("price") || 0), cond: val("cond"), title }); MODAL = null; MKF = "all"; save(); render(); toast(t("market.posted")); });
  }
  if (kind === "proj") {
    const name = val("name"); if (!name) return;
    const id = "upj" + Date.now(); S.projects.unshift({ id, course: val("course"), members: [ME], name, tasks: [] }); PJ = id; MODAL = null; save(); render(); toast(t("projects.created"));
  }
  if (kind === "task") {
    const text = f.querySelector("#tk-text").value.trim(); if (!text) { f.querySelector("#tk-text").focus(); return; }
    const pj = projectsAll().find((p) => p.id === f.dataset.arg); tasksOf(pj);
    S.projTasks[pj.id].added.push({ id: "ut" + Date.now(), col: "todo", who: f.querySelector("#tk-who").value, text }); save(); render(); document.getElementById("tk-text")?.focus();
  }
  if (kind === "poll") {
    const q = val("q"), opts = [1, 2, 3, 4].map((n) => val("o" + n)).filter(Boolean);
    if (!q || opts.length < 2) { MODAL.err = t("poll.err"); renderKeep(f); return; }
    guard(q + " " + opts.join(" "), () => { const course = val("course"); S.posts.unshift({ id: "up" + Date.now(), type: "poll", by: MEPROF, ts: Date.now(), course, comm: lc(course), text: q, options: opts, votes: opts.map(() => 0), helpful: 0, comments: [] }); MODAL = null; save(); render(); toast(t("poll.done")); });
  }
}

/* ── phone gestures: swipe to save, edge swipe back, long-press quick actions ── */
let TS = null, LPT = null, LPFIRED = false;
document.addEventListener("touchstart", (e) => {
  if (e.touches.length !== 1 || e.target.closest("#vp, .modal, input, textarea, select")) { TS = null; return; }
  const p = e.touches[0], lp = e.target.closest("[data-lp]");
  TS = { x: p.clientX, y: p.clientY, post: e.target.closest(".post:not(.skel)"), edge: ar() ? p.clientX > innerWidth - 22 : p.clientX < 22 };
  clearTimeout(LPT); LPFIRED = false;
  if (lp) LPT = setTimeout(() => { LPFIRED = true; MODAL = { kind: "quick", code: lp.dataset.lp }; render(); haptic(12); }, 520);
}, { passive: true });
document.addEventListener("touchmove", (e) => {
  if (!TS) return;
  const p = e.touches[0], dx = p.clientX - TS.x, dy = p.clientY - TS.y;
  if (Math.hypot(dx, dy) > 10) clearTimeout(LPT);
  if (TS.post && Math.abs(dx) > Math.abs(dy) * 1.5 && Math.abs(dx) > 12) { TS.post.style.transform = `translateX(${dx * 0.35}px)`; TS.post.classList.add("swiping"); }
}, { passive: true });
document.addEventListener("touchend", (e) => {
  clearTimeout(LPT);
  if (LPFIRED) setTimeout(() => (LPFIRED = false), 450); // swallow only the click that ends the long press
  if (!TS) return;
  const p = e.changedTouches[0], dx = p.clientX - TS.x, dy = p.clientY - TS.y;
  if (TS.post) { TS.post.style.transform = ""; TS.post.classList.remove("swiping"); }
  if (TS.post && Math.abs(dx) > 90 && Math.abs(dy) < 40) { const id = TS.post.id.slice(5); S.saved[id] = !S.saved[id]; haptic(15); save(); render(); toast(S.saved[id] ? t("gest.saved") : t("post.unsave")); }
  else if (TS.edge && (ar() ? dx < -80 : dx > 80) && Math.abs(dy) < 60 && location.hash) history.back();
  TS = null;
}, { passive: true });
document.addEventListener("click", (e) => { if (LPFIRED && e.target.closest("[data-lp]")) { LPFIRED = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
document.addEventListener("contextmenu", (e) => { if (e.target.closest("[data-lp]") && matchMedia("(pointer:coarse)").matches) e.preventDefault(); });


/* ── render & interactions ─────────────────────────────────────────────── */
function applyTheme() {
  const root = document.documentElement;
  if (S.theme === "system") delete root.dataset.theme; else root.dataset.theme = isDark() ? "dark" : "light";
  root.dataset.oled = S.theme === "oled";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", S.theme === "oled" ? "#02060A" : isDark() ? "#0B1521" : "#E3F1F8");
}
function render() {
  const r = parse();
  const root = document.documentElement;
  root.lang = S.lang; root.dir = I[S.lang].dir; applyTheme();
  root.dataset.accent = S.accent; root.dataset.size = S.fontSize; root.dataset.season = S.season;
  root.dataset.contrast = S.contrast; root.dataset.spacing = S.spacing; root.dataset.readable = S.readable;
  if (S.tod) root.dataset.tod = tod(); else delete root.dataset.tod;
  if (S.specTint) root.dataset.spec = S.spec; else delete root.dataset.spec;
  if (S.readable) lazyFont("f-read", FONT_READ);
  trackLast(r);
  if (S.entered && r.v === "course" && S.recent[0] !== r.code) { S.recent = [r.code, ...S.recent.filter((x) => x !== r.code)].slice(0, 5); save(); }
  if (S.entered && r.v === "messages" && r.id && !S.convRead[r.id]) { S.convRead[r.id] = true; save(); }
  const onb = S.entered && !S.onboarded && S.role === "student";
  const title = !S.entered ? t("auth.title") : onb ? t("onb.t1") : r.v === "course" ? cname(r.code) : r.v === "comm" ? L(comm(r.id).name) : r.v === "user" ? pname(r.id) : r.v === "room" ? roomTitle(roomsAll().find((x) => x.id === r.id)) : t("nav." + navKey(r.v));
  document.title = `${title} · UNYDE`;
  if (!DRAWER) DSEEN = null;
  if (!MODAL) SEEN = null;
  app.innerHTML = !S.entered ? signin() : onb ? onboarding() : shell(r);
  LASTV = location.hash;
  mascotize();
  window.lucide?.createIcons?.();
  applyDigits(); setFavicon();
  const m = document.getElementById("msgs"); if (m) m.scrollTop = m.scrollHeight;
  const th = document.getElementById("thread"); if (th) th.scrollTop = th.scrollHeight;
  if (document.getElementById("vp")) setupMap();
  if (MODAL?.kind === "cmd") { const q = document.getElementById("cmd-q"); if (q && document.activeElement !== q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }
  if (POP) setTimeout(() => (POP = null), 400);
  POMOK = ""; pomoTick();
}

function lang(next) {
  S.lang = next || (S.lang === "ar" ? "en" : "ar");
  Z.key = ""; save(); render(); toast(t("toastLang"));
}
function enter() {
  S.entered = true; AUTH = { err: null, loading: false, show: false, id: "" };
  setTimeout(() => newBadges(true), 0);
  try { sessionStorage.setItem("unyde-session", "1"); } catch {}
  save(); location.hash = homeRoute();
  if (S.onboarded && S.role === "student") { SKEL = true; setTimeout(() => { SKEL = false; if (parse().v === "home" && !MODAL) render(); }, 450); }
  render();
}

addEventListener("hashchange", (e) => { DRAWER = null; NOTIF = false; MODAL = null; EDIT = false; MENU = null; RXP = null; if (!location.hash.startsWith("#profile")) VIEWAS = false;
  const from = (() => { try { return new URL(e.oldURL).hash; } catch { return LASTV; } })(); SCROLL[from] = scrollY;
  const kind = navDir(from, location.hash), y = kind.t === "back" ? SCROLL[location.hash] || 0 : 0;
  flowTo(() => { render(); scrollTo({ top: y, behavior: "instant" }); }, kind); });

let blockClick = false;
document.addEventListener("click", (e) => {
  if (blockClick) { blockClick = false; e.preventDefault(); e.stopPropagation(); return; }
  const el = e.target.closest("[data-act]");
  if (NOTIF && !e.target.closest(".bell")) { NOTIF = false; if (!el) { render(); return; } }
  if (MENU && !e.target.closest(".ph-m")) { MENU = null; if (!el) { render(); return; } }
  if (RXP && !e.target.closest(".rx-w")) { RXP = null; if (!el) { render(); return; } }
  if (!el) return;
  if (el.dataset.act === "closemodal" && e.target.closest("[data-stop]") && !e.target.closest("button[data-act=closemodal]")) return;
  const a = el.dataset.act, arg = el.dataset.arg ?? "";
  const [c, x, y] = arg.split("|");
  switch (a) {
    case "enter": enter(); break;
    case "exit": e.preventDefault(); S.entered = false; save(); try { sessionStorage.removeItem("unyde-session"); } catch {} location.hash = ""; render(); break;
    case "lang": lang(); break;
    case "theme": S.theme = isDark() ? "light" : "dark"; save(); render(); break;
    default: act2(a, arg, c, x, y, e); break;
    case "pwshow": { const pw = document.getElementById("a-pw")?.value || ""; AUTH.id = document.getElementById("a-id")?.value || ""; AUTH.show = !AUTH.show; render(); const f = document.getElementById("a-pw"); if (f) { f.value = pw; f.focus(); } break; }
    case "forgot": toast(t("auth.forgotToast")); break;
    case "notif": NOTIF = !NOTIF; render(); break;
    case "markall": S.read = allNotifs().map((n) => n.id); save(); render(); break;
    case "note": {
      S.read = [...new Set([...S.read, arg])]; save(); NOTIF = false;
      const n = allNotifs().find((q) => q.id === arg);
      if (n?.ev) go("events");
      else if (n?.post) { const p = postById(n.post); OPEN.add(n.post); go("c-" + p.comm); setTimeout(() => document.getElementById("post-" + n.post)?.scrollIntoView({ block: "center" }), 60); }
      else if (n?.conv) go("m-" + n.conv);
      else if (n && inPlan(n.course)) go("course-" + lc(n.course)); else render();
      break;
    }
    case "node": if (parse().v === "plan") { DRAWER = arg; render(); } else go("course-" + lc(arg) + "-about"); break;
    case "closedrawer": DRAWER = null; DSEEN = null; render(); break;
    case "toggle": {
      const set = new Set(S.done[S.spec]);
      const added = !set.has(arg); added ? set.add(arg) : set.delete(arg);
      S.done[S.spec] = [...set]; save(); render(); if (added) celebrate(t("fx.courseDone")); break;
    }
    case "filter": FILTER = arg; render(); break;
    case "pview": PLANVIEW = arg; render(); break;
    case "zoom": zoomBtn(arg); break;
    case "cf": CF = arg; render(); break;
    case "feedf": FEEDF = arg; render(); break;
    case "match": MATCH[c] = x; render(); break;
    case "matgo": MATCH[c] = x; break;
    case "file": MODAL = { kind: "file", id: arg, page: 1 }; render(); document.querySelector(".sheet button")?.focus(); break;
    case "fpage": MODAL.page += +arg; render(); break;
    case "closemodal": MODAL = null; COMP = null; render(); break;
    case "askfile": { const f = fileById(arg); MODAL = null; DRAFT[f.code] = (S.lang === "ar" ? "اشرح لي " : "Explain ") + fileTitle(f); CHAT[f.code] = null; go(`course-${lc(f.code)}`); setTimeout(focusComposer, 50); break; }
    case "askpost": { const p = postById(arg); DRAFT[p.course] = ptext(p); CHAT[p.course] = null; go(`course-${lc(p.course)}`); setTimeout(() => document.getElementById("composer")?.focus(), 60); break; }
    case "upload": toast(t("mat.uploadDemo")); break;
    case "newchat": CHAT[arg] = null; DRAFT[arg] = ""; render(); focusComposer(); break;
    case "selchat": CHAT[c] = x; render(); break;
    case "sug": { const code = parse().code; if (code) { CHAT[code] = null; send(code, arg); } break; }
    case "propt": {
      const p = P[c];
      if (x === "chs") p.chs = y === "all" ? [] : p.chs.includes(+y) ? p.chs.filter((i) => i !== +y) : [...p.chs, +y];
      else p[x] = x === "n" ? +y : y;
      p.err = false; render(); break;
    }
    case "prstart": startPractice(arg); render(); break;
    case "prpick": { const p = P[c], item = p.qs[p.i]; item.pick = optionsFor(c, item)[+x][0]; render(); break; }
    case "prcheck": { const it = P[arg].qs[P[arg].i]; it.checked = true; markDay("practice"); if (it.pick !== D.questions[arg][it.qi].a) S.cards[arg + "~" + it.qi] = { box: 0, due: Date.now() }; save(); render(); break; }
    case "prnext": { const p = P[arg]; if (p.i < p.qs.length - 1) p.i++; else p.step = "done"; render(); break; }
    case "pragain": startPractice(arg); render(); break;
    case "prchange": P[arg].step = "setup"; render(); break;
    case "sq": SQ = arg; render(); document.getElementById("q")?.focus(); break;
    case "editon": EDIT = true; render(); document.getElementById("pf-name")?.focus(); break;
    case "editoff": EDIT = false; render(); break;
    case "viewas": VIEWAS = !VIEWAS; EDIT = false; render(); break;
    case "viewas-go": VIEWAS = true; break;
    case "reset": MODAL = { kind: "reset" }; render(); break;
    case "doreset": { const l = S.lang, th = S.theme; S = { ...fresh(l), theme: th, entered: true }; MODAL = null; DRAWER = null; for (const k in P) delete P[k]; OPEN.clear(); save(); go("home"); toast(t("set.resetDone")); break; }
    // social
    case "compose": openCompose(c || "post", x, y); break;
    case "ctype": COMP.type = arg; COMP.err = null; if (arg === "announcement" && !COMP.course) COMP.course = PROFC[0]; render(); break;
    case "menu": MENU = MENU === arg ? null : arg; render(); break;
    case "helpful": S.helpful[arg] = !S.helpful[arg]; if (S.helpful[arg]) POP = arg; save(); render(); break;
    case "save": S.saved[arg] = !S.saved[arg]; MENU = null; save(); render(); toast(S.saved[arg] ? t("post.saved") : t("post.unsave")); break;
    case "opencm": OPEN.has(arg) && !e.target.closest(".more") ? OPEN.delete(arg) : OPEN.add(arg); render(); document.getElementById("cf-" + arg)?.focus(); break;
    case "accept": S.accepted[c] = x; save(); render(); break;
    case "hide": S.hidden.push(arg); MENU = null; save(); render(); toast(t("post.hidden")); break;
    case "delpost": S.posts = S.posts.filter((p) => p.id !== arg); S.ach = S.ach.filter((a) => a !== postById(arg)?.ach); MENU = null; save(); render(); toast(t("post.deleted")); break;
    case "report": MENU = null; MODAL = { kind: "report", id: arg }; render(); break;
    case "doreport": S.hidden.push(arg); S.reported.push(arg); MODAL = null; save(); render(); toast(t("report.done")); break;
    case "join": {
      const cm = comm(arg);
      if (S.joined.includes(arg)) { S.joined = S.joined.filter((j) => j !== arg); save(); render(); }
      else if (cm.kind === "cross" && !S.privacy.cross) { MODAL = { kind: "cross", id: arg }; render(); }
      else { S.joined.push(arg); save(); render(); }
      break;
    }
    case "crossok": S.privacy.cross = true; S.joined.push(arg); MODAL = null; save(); render(); toast(t("priv.saved")); break;
    case "dm": startConv(arg); break;
    case "reqok": S.reqs[arg] = "accepted"; save(); render(); toast(t("msg.acceptedT")); break;
    case "reqno": S.reqs[arg] = "declined"; save(); go("messages"); toast(t("msg.declined")); break;
    case "export": {
      const blob = new Blob([JSON.stringify({ note: "UNYDE demo data from this browser", ...S }, null, 2)], { type: "application/json" });
      const u = URL.createObjectURL(blob), link = document.createElement("a");
      link.href = u; link.download = "unyde-demo-data.json"; document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(u), 1000); toast(t("priv.exported")); break;
    }
  }
});

document.addEventListener("submit", (e) => {
  const f = e.target.closest("[data-form]"); if (!f) return;
  e.preventDefault();
  const kind = f.dataset.form;
  if (kind === "chat") send(f.dataset.arg, f.querySelector("textarea").value);
  if (kind === "signin") {
    const id = f.elements.id.value.trim(), pw = f.elements.pw.value;
    AUTH.id = id; S.remember = f.elements.remember.checked;
    AUTH.err = !/^\d{4,12}$/.test(id) ? "id" : !pw ? "pw" : null;
    if (AUTH.err) { render(); document.getElementById(AUTH.err === "id" ? "a-id" : "a-pw")?.focus(); return; }
    AUTH.loading = true; render();
    setTimeout(() => { S.sid = id; enter(); }, 750);
  }
  if (kind === "compose") guard(`${COMP.text} ${COMP.title} ${COMP.org}`, publish);
  if (kind === "comment") {
    const input = f.querySelector("input"), text = input.value.trim(), pid = f.dataset.arg;
    if (!text) { input.focus(); return; }
    guard(text, () => {
      (S.comments[pid] ??= []).push({ id: "uc" + Date.now(), by: myId(), ts: Date.now(), text });
      markDay("post"); save(); render();
      if (S.role === "prof" && parse().v === "prof") toast(t("prof.answered"));
      document.getElementById("cf-" + pid)?.focus();
    });
  }
  if (kind === "dm") {
    const ta = f.querySelector("textarea"), text = ta.value.trim(), cid = f.dataset.arg;
    if (!text) return;
    guard(text, () => { (S.dms[cid] ??= []).push({ by: ME, ts: Date.now(), text }); DMDRAFT[cid] = ""; save(); render(); document.getElementById("dm-in")?.focus(); });
  }
  if (form6(kind, f)) return;
  form2(kind, f);
  if (kind === "profile") {
    const fd = new FormData(f), name = String(fd.get("name") || "").trim();
    if (!name) return;
    S.name = name.slice(0, 40); S.year = +fd.get("year"); S.headline = String(fd.get("headline") || "").trim().slice(0, 80); S.bio = String(fd.get("bio") || "").trim().slice(0, 280); S.cover = Math.max(0, Math.min(5, +fd.get("cover") || 0));
    if (fd.get("spec") !== S.spec) { S.spec = fd.get("spec"); DRAWER = null; Z.key = ""; CF = "all"; FILTER = "all"; }
    EDIT = false; save(); render(); toast(t("profile.saved"));
  }
});
document.addEventListener("input", (e) => {
  const el = e.target;
  if (input6(el)) return;
  if (el.id === "q") { SQ = el.value; const r = document.getElementById("results"); r.innerHTML = searchResults(); window.lucide?.createIcons?.(); applyDigits(r); }
  if (el.id === "mq") { MSGQ = el.value; render(); const n = document.getElementById("mq"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }
  if (el.dataset.comp && COMP) { COMP[el.dataset.comp] = el.value; COMP.err = null; }
  if (el.id === "cp-text" && COMP?.type === "question") { const d = document.getElementById("dups"); if (d) { d.innerHTML = dupsHTML(); window.lucide?.createIcons?.(); } }
  if (el.id === "cmd-q") { CMDQ = el.value; CMDI = 0; const l = document.getElementById("cmd-list"); l.innerHTML = cmdList(); window.lucide?.createIcons?.(); }
  if (el.id === "dm-in") { const cid = parse().id; if (cid) DMDRAFT[cid] = el.value; }
  if (el.id === "composer" || el.id === "dm-in" || el.id === "rm-in") { if (el.id === "composer") { const c = parse().code; if (c) DRAFT[c] = el.value; } el.style.height = "auto"; el.style.height = Math.min(el.scrollHeight, 140) + "px"; }
});
document.addEventListener("change", (e) => {
  const el = e.target;
  if (change6(el) || change5(el)) return;
  if (el.id === "cp-file") { readPhoto(el.files[0]); return; }
  if (el.dataset.comp && COMP) { COMP[el.dataset.comp] = el.value; if (el.dataset.comp === "course" && el.value) { COMP.comm = lc(el.value); render(); } return; }
  if (el.dataset.priv) { const k = el.dataset.priv; S.privacy[k] = el.type === "checkbox" ? el.checked : el.value; save(); toast(t("priv.saved")); return; }
  if (el.dataset.hshow) { const w = el.dataset.hshow; S.home.hide = el.checked ? S.home.hide.filter((x) => x !== w) : [...S.home.hide, w]; save(); render(); return; }
  if (el.dataset.onb) { const set = new Set(S.done[S.spec]); el.checked ? set.add(el.dataset.onb) : set.delete(el.dataset.onb); S.done[S.spec] = [...set]; save(); render(); return; }
  if (el.dataset.exam) { const [c, i] = el.dataset.exam.split("|"), ex = S.exam[c]; ex.chs = el.checked ? [...new Set([...ex.chs, +i])] : ex.chs.filter((q) => q !== +i); markDay("exam"); save(); render(); if (el.checked && ex.chs.length === C[c].ch.length) celebrate(t("fx.examReady")); return; }
  if (el.dataset.path) { PATH.skip = el.value; render(); return; }
  if (el.dataset.pt) { S.partner.course = el.value; save(); render(); return; }
  const k = el.dataset.set; if (!k) return;
  if (k === "accent") { S.accent = el.value; save(); render(); }
  if (k === "season") { S.season = el.value; save(); render(); }
  if (k === "digits") { S.digits = el.value; save(); render(); }
  if (["contrast", "spacing", "sound", "haptics"].includes(k)) { S[k] = el.checked; save(); render(); if (k === "sound" && el.checked) sound("tap"); if (k === "haptics" && el.checked) haptic(20); }
  if (k === "fsize") { S.fontSize = el.value; save(); render(); }
  if (k === "focus") { S.focus = el.checked; save(); render(); }
  if (k === "lang") lang(el.value);
  if (k === "ailang") { S.aiLang = el.value; save(); toast(t("set.saved")); }
  if (k === "theme") { S.theme = el.value; save(); render(); }
  if (k === "role") { S.role = el.value; if (S.role !== "student") S.focus = false; save(); location.hash = homeRoute(); render(); }
  if (k === "notif") { S.notif[el.dataset.arg] = el.checked; save(); toast(t("set.saved")); }
});
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && S.entered && (S.onboarded || S.role !== "student")) { e.preventDefault(); if (MODAL?.kind === "cmd") { MODAL = null; render(); } else openCmd(); return; }
  if (MODAL?.kind === "cmd" && e.target.id === "cmd-q") {
    const n = cmdItems().length;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); CMDI = n ? (CMDI + (e.key === "ArrowDown" ? 1 : n - 1)) % n : 0; document.getElementById("cmd-list").innerHTML = cmdList(); window.lucide?.createIcons?.(); document.querySelector(".cmd-it.on")?.scrollIntoView({ block: "nearest" }); return; }
    if (e.key === "Enter") { e.preventDefault(); document.querySelector(".cmd-it.on")?.click(); return; }
  }
  if (e.key === "Escape") { if (MODAL) { MODAL = null; COMP = null; } else if (DRAWER) DRAWER = null; else if (MENU) MENU = null; else if (NOTIF) NOTIF = false; else return; render(); }
  if (e.key === "Enter" && !e.shiftKey && (e.target.id === "composer" || e.target.id === "dm-in" || e.target.id === "rm-in")) { e.preventDefault(); e.target.form.requestSubmit(); }
});
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => { if (S.theme === "system") render(); });

/* ── map pan & zoom ────────────────────────────────────────────────────── */
const ptrs = new Map(); let drag = null;
function applyZ() { const cv = document.getElementById("cv"); if (cv) cv.style.transform = `translate(${Z.x}px,${Z.y}px) scale(${Z.k})`; }
function vpSize() { const vp = document.getElementById("vp"); return { vp, w: vp.clientWidth, h: vp.clientHeight, W: +vp.dataset.w, H: +vp.dataset.h }; }
function fit() {
  const { w, h, W, H } = vpSize();
  Z.k = Math.max(0.3, Math.min(1, Math.min(w / W, h / H) * 0.92));
  Z.x = (w - W * Z.k) / 2; Z.y = Math.max(8, (h - H * Z.k) / 2);
}
function initView() {
  const { w, W } = vpSize();
  if (w >= 900) fit();
  else { Z.k = 0.68; Z.y = 6; Z.x = ar() ? w - W * Z.k - 8 : 8; }
}
function zoomAt(f, cx, cy) {
  const { vp } = vpSize(), r = vp.getBoundingClientRect(), px = cx - r.left, py = cy - r.top;
  const nk = Math.max(0.3, Math.min(1.8, Z.k * f));
  Z.x = px - (px - Z.x) * (nk / Z.k); Z.y = py - (py - Z.y) * (nk / Z.k); Z.k = nk; applyZ();
}
function zoomBtn(d) {
  const { vp } = vpSize(), r = vp.getBoundingClientRect();
  if (d === "fit") { fit(); applyZ(); } else zoomAt(d === "in" ? 1.25 : 0.8, r.left + r.width / 2, r.top + r.height / 2);
}
function setupMap() {
  const key = S.spec + S.lang;
  if (Z.key !== key) { Z.key = key; initView(); }
  applyZ();
  const vp = document.getElementById("vp");
  vp.addEventListener("wheel", (e) => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY); }, { passive: false });
  vp.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".zoom")) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    drag = { x: e.clientX, y: e.clientY, zx: Z.x, zy: Z.y, moved: false, dist: null };
  });
}
addEventListener("pointermove", (e) => {
  if (!drag || !ptrs.has(e.pointerId)) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const vp = document.getElementById("vp"); if (!vp) return;
  if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
    if (drag.dist) zoomAt(d / drag.dist, (a.x + b.x) / 2, (a.y + b.y) / 2);
    drag.dist = d; drag.moved = true; return;
  }
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) < 5) return;
  drag.moved = true; vp.classList.add("drag");
  Z.x = drag.zx + dx; Z.y = drag.zy + dy; applyZ();
});
const endPtr = (e) => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  if (ptrs.size === 0 && drag) { if (drag.moved) blockClick = true; setTimeout(() => (blockClick = false), 0); document.getElementById("vp")?.classList.remove("drag"); drag = null; }
  else if (drag) { drag.dist = null; const p = [...ptrs.values()][0]; drag.x = p.x; drag.y = p.y; drag.zx = Z.x; drag.zy = Z.y; }
};
addEventListener("pointerup", endPtr); addEventListener("pointercancel", endPtr);
addEventListener("resize", () => { if (document.getElementById("vp") && innerWidth >= 900) { fit(); applyZ(); } });

/* ── boot ──────────────────────────────────────────────────────────────── */
function start(d) {
  if (d && d.done) S = load(d);
  let session = false; try { session = !!sessionStorage.getItem("unyde-session"); } catch {}
  if (S.entered && !S.remember && !session) { S.entered = false; save(); }
  window.claude?.hot?.snapshot?.(() => S);
  render(); splash(); newBadges(true);
}
try { if ("serviceWorker" in navigator && window.top === window && /^(https:|http:\/\/(localhost|127\.0\.0\.1))/.test(location.href)) navigator.serviceWorker.register("sw.js").catch(() => {}); } catch {}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
