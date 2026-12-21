/* UNYDE interactive prototype v7 — part 1 of 6: state, helpers, people, communities, posts, materials, routing, sign-in.
 * Plain scripts that share one global scope, loaded in order by index.html (core → views → design → flow → tools → main).
 * Reads demo data from window.UNYDE_DATA and text from window.UNYDE_I18N. All state stays in this browser (localStorage). */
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
    v: 7, accent: "blue", season: "none", digits: "latn", contrast: false, spacing: false, sound: false, haptics: true, act: {}, cover: 0, react: {},
    home: { order: ["continue", "today", "stories", "tools", "lecture", "progress", "week", "word", "day", "comms"], hide: [], size: {} },
    // v5
    last: null, voice: false, digest: false, quiet: { on: false, from: "22:00", to: "07:00" }, offline: [], readable: false, icon: "grad",
    cnt: {}, todayPlan: null, goal: 5, goalMet: {}, examDismiss: {}, helped: {}, tips: [], mentor: { want: false, give: false }, mreq: {}, badges: {},
    pomo: null, pomoMin: false, myCards: [], mySched: [], kday: {}, word: null, letter: null, frame: "none", tod: true, specTint: true, swipe: true, uicons: true, stars: true
  };
}
function mergeHome(h, def) { if (!h?.order) return def; const order = [...def.order.filter((k) => !h.order.includes(k) && ["continue", "today"].includes(k)), ...h.order.filter((k) => def.order.includes(k))]; for (const k of def.order) if (!order.includes(k)) order.push(k); return { order, hide: (h.hide || []).filter((k) => def.order.includes(k)), size: { ...(h.size || {}) } }; }
let S = fresh();
const load = (s) => { const f = fresh(); return { ...f, ...s, privacy: { ...f.privacy, ...(s.privacy || {}) }, notif: { ...f.notif, ...(s.notif || {}) }, partner: { ...f.partner, ...(s.partner || {}) }, home: mergeHome(s.home, f.home), quiet: { ...f.quiet, ...(s.quiet || {}) }, mentor: { ...f.mentor, ...(s.mentor || {}) }, cnt: { ...(s.cnt || {}) }, ...(s.v >= 5 ? {} : { v: 5, accent: "blue", theme: "dark" }) }; };
/* stored data is checked and repaired before anything reads it (moved here so it exists when it runs) */
function repair(s) {
  const f = fresh(), kind = (v) => (Array.isArray(v) ? "array" : v === null ? "null" : typeof v);
  for (const k of Object.keys(f)) if (k in s && f[k] !== null && s[k] !== null && kind(f[k]) !== kind(s[k])) { s[k] = f[k]; REPAIRED = true; }
  if (s.home && !Array.isArray(s.home.order)) { s.home = f.home; REPAIRED = true; }
  return s;
}
function restore() {
  let raw = null; try { raw = localStorage.getItem(KEY); } catch {}
  if (!raw) return;
  try { const s = JSON.parse(raw); if (s && typeof s === "object" && s.done) S = load(repair(s)); }
  catch { try { localStorage.setItem(KEY + "-broken", raw); } catch {} REPAIRED = true; }
}
var REPAIRED = false, SAVEWARN = false; // declared before restore() runs
restore();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { if (!SAVEWARN) { SAVEWARN = true; setTimeout(() => toast(t("q7.saveFail")), 0); } } }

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
document.getElementById("fonts")?.setAttribute("media", "all"); // v7: web fonts load without blocking the first paint
const ICO = window.UNYDE_ICONS || {}, UICO = window.UNYDE_UICONS || {};
const ic = (n) => { const u = S.uicons !== false && UICO[n], inner = u || ICO[n]; if (!inner) console.warn("UNYDE: missing icon", n);
  return `<svg class="lucide lucide-${n}${u ? " uic" : ""}" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner || ""}</svg>`; };
function lookup(lang, path) { return path.split(".").reduce((o, k) => (o == null ? o : o[k]), I[lang]); }
function t(path, p = {}, lang = S.lang) {
  let v = lookup(lang, path);
  if (v == null) v = lookup("en", path);
  if (typeof v !== "string") return v ?? path;
  const out = v.replace(/\{(\w+)\}/g, (_, k) => (p[k] ?? ""));
  return /\d/.test(out) ? (lang === "ar" ? arCount(out) : enCount(out)) : out;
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
  return list.length ? `<div class="feed">${list.map(postHTML).join("")}</div>` : `<div class="card empty">${mascot("empty")}<p>${emptyMsg}</p></div>`;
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
    <header class="auth-top">${themeBtn("soft")}<button class="btn soft sm" data-act="lang">${ic("languages")}<span lang="${S.lang === "ar" ? "en" : "ar"}">${t("switchLang")}</span><span class="sr"> · ${esc(t("switchLangLabel"))}</span></button></header>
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
