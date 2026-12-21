/* UNYDE interactive prototype v7 — part 4 of 6: v6 page flow and study tools, v7 quality and polish.
 * Plain scripts that share one global scope, loaded in order by index.html (core → views → design → flow → tools → main).
 * Reads demo data from window.UNYDE_DATA and text from window.UNYDE_I18N. All state stays in this browser (localStorage). */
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
    ${sw("st-tod", "tod", t("flow.tod"))}${sw("st-spec", "specTint", t("flow.spec"))}${sw("st-swipe", "swipe", t("flow.swipe"))}${sw("st-sound", "sound", t("flow.sound"))}${sw("st-uicons", "uicons", t("q7.uicons"))}${sw("st-stars", "stars", t("q7.stars"))}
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

/* ── v7: quality and polish ────────────────────────────────────────────── */

/* Number agreement. Arabic: 1 and 2 use the singular and dual forms, 3 to 10 the plural, 11 to 99
   the singular accusative and 100 or more the singular. English: "1 day", not "1 days". */
const ARN = [
  ["ساعات معتمدة", "ساعة معتمدة", "ساعتان معتمدتان", "ساعتين معتمدتين", "ساعات معتمدة", "ساعة معتمدة", "f"],
  ["أيام", "يوم", "يومان", "يومين", "أيام", "يوماً", "m"], ["ساعات", "ساعة", "ساعتان", "ساعتين", "ساعات", "ساعة", "f"],
  ["دقائق", "دقيقة", "دقيقتان", "دقيقتين", "دقائق", "دقيقة", "f"], ["بطاقات", "بطاقة", "بطاقتان", "بطاقتين", "بطاقات", "بطاقة", "f"],
  ["مواد", "مادة", "مادتان", "مادتين", "مواد", "مادة", "f"], ["فصول", "فصل", "فصلان", "فصلين", "فصول", "فصلاً", "m"],
  ["أعضاء", "عضو", "عضوان", "عضوين", "أعضاء", "عضواً", "m"], ["طلاب", "طالب", "طالبان", "طالبين", "طلاب", "طالباً", "m"],
  ["إجابات", "إجابة", "إجابتان", "إجابتين", "إجابات", "إجابة", "f"], ["تعليقات", "تعليق", "تعليقان", "تعليقين", "تعليقات", "تعليقاً", "m"],
  ["أسئلة", "سؤال", "سؤالان", "سؤالين", "أسئلة", "سؤالاً", "m"], ["رسائل", "رسالة", "رسالتان", "رسالتين", "رسائل", "رسالة", "f"],
  ["أوسمة", "وسام", "وسامان", "وسامين", "أوسمة", "وساماً", "m"], ["ملفات", "ملف", "ملفان", "ملفين", "ملفات", "ملفاً", "m"],
  ["صفحات", "صفحة", "صفحتان", "صفحتين", "صفحات", "صفحة", "f"], ["شرائح", "شريحة", "شريحتان", "شريحتين", "شرائح", "شريحة", "f"],
  ["مرات", "مرة", "مرتان", "مرتين", "مرات", "مرة", "f"], ["أسابيع", "أسبوع", "أسبوعان", "أسبوعين", "أسابيع", "أسبوعاً", "m"],
  ["تحديثات", "تحديث", "تحديثان", "تحديثين", "تحديثات", "تحديثاً", "m"], ["تذكيرات", "تذكير", "تذكيران", "تذكيرين", "تذكيرات", "تذكيراً", "m"],
  ["دنانير", "دينار", "ديناران", "دينارين", "دنانير", "ديناراً", "m"]
];
const ARNOUN = new Map(); for (const row of ARN) for (const f of row.slice(0, 6)) if (!ARNOUN.has(f)) ARNOUN.set(f, row);
const ARNRE = new RegExp(`(^|[\\s(«:،])(\\d+)\\s+(${[...ARNOUN.keys()].sort((a, b) => b.length - a.length).join("|")})(?![\\u0621-\\u064A])`, "g");
const PREP = /(بعد|قبل|من|في|خلال|لمدة|حوالي)\s*$/;
function arCount(s) {
  return s.replace(ARNRE, (all, pre, num, noun, off, str) => {
    const n = +num, row = ARNOUN.get(noun), fem = row[6] === "f", afterPrep = PREP.test(str.slice(0, off + pre.length));
    if (n === 1) return pre + row[1] + (afterPrep ? "" : fem ? " واحدة" : " واحد");
    if (n === 2) return pre + (afterPrep ? row[3] : row[2]);
    if (n >= 3 && n <= 10) return `${pre}${num} ${row[4]}`;
    if (n >= 11 && n <= 99) return `${pre}${num} ${row[5]}`;
    return `${pre}${num} ${row[1]}`;
  });
}
const ENONE = { days: "day", hours: "hour", minutes: "minute", cards: "card", courses: "course", members: "member", students: "student", answers: "answer", comments: "comment", questions: "question", messages: "message", badges: "badge", files: "file", pages: "page", slides: "slide", times: "time", weeks: "week", updates: "update", reminders: "reminder", terms: "term", semesters: "semester", votes: "vote", tasks: "task", "credit hours": "credit hour", "summer semesters": "summer semester", "active days": "active day", "right so far": "right so far" };
const ENRE = new RegExp(`\\b1 (${Object.keys(ENONE).sort((a, b) => b.length - a.length).join("|")})\\b`, "g");
const enCount = (s) => s.replace(ENRE, (_, w) => "1 " + ENONE[w]);

/* Pages update in place: only what changed is touched, so focus, typing and scroll stay where they are */
function morph(root, html) {
  const tpl = document.createElement("template"); tpl.innerHTML = html;
  morphKids(root, tpl.content);
}
const sameKind = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.nodeType !== 1 || ((a.id || "") === (b.id || "") && (a.getAttribute("data-w") || "") === (b.getAttribute("data-w") || "")));
function morphKids(from, to) {
  let cur = from.firstChild;
  for (let n = to.firstChild; n; ) {
    const next = n.nextSibling;
    let match = cur && sameKind(cur, n) ? cur : null;
    if (!match && n.nodeType === 1 && n.id) for (let s = cur; s; s = s.nextSibling) if (s.nodeType === 1 && s.id === n.id && s.nodeName === n.nodeName) { match = s; break; }
    if (match) { if (match !== cur) from.insertBefore(match, cur); else cur = cur.nextSibling; morphEl(match, n); }
    else from.insertBefore(n, cur);
    n = next;
  }
  while (cur) { const nx = cur.nextSibling; from.removeChild(cur); cur = nx; }
}
function morphEl(a, b) {
  if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  if (a.isEqualNode(b)) return;
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  const tag = a.nodeName;
  if (tag === "INPUT") {
    if (a.type === "checkbox" || a.type === "radio") a.checked = b.hasAttribute("checked");
    else if (a.type !== "file") { const v = b.getAttribute("value") ?? ""; if (a.value !== v) a.value = v; }
    return;
  }
  if (tag === "TEXTAREA") { const v = b.textContent; if (a.value !== v) a.value = v; return; }
  if (tag === "SELECT") { const opts = [...b.children]; let idx = opts.findIndex((o) => o.hasAttribute("selected")); morphKids(a, b); a.selectedIndex = idx < 0 ? 0 : idx; return; }
  morphKids(a, b);
}

/* stored data: repaired if it is broken or from an old version, never a blank screen */

/* a friendly page if something breaks */
function crashView(err) {
  const a = ar();
  return `<div class="auth crash"><main class="auth-card" id="main" role="alert">${mascot("calm")}<h1>${a ? "حدث خطأ غير متوقع" : "Something went wrong"}</h1>
    <p class="muted">${a ? "بياناتك محفوظة على هذا الجهاز. جرّب الرجوع أو إعادة التحميل." : "Your data is still saved on this device. Try going back or reloading."}</p>
    <div class="row-btns" style="justify-content:center;margin-top:14px"><button class="btn" data-act="crash" data-arg="back">${a ? "رجوع" : "Go back"}</button><button class="btn" data-act="crash" data-arg="home">${a ? "الرئيسية" : "Home"}</button><button class="btn primary" data-act="crash" data-arg="reload">${a ? "إعادة التحميل" : "Reload"}</button></div>
    <details style="margin-top:16px"><summary class="small muted">${a ? "خيارات أخرى" : "More options"}</summary><p class="small muted" style="margin:8px 0">${a ? "إذا تكرر الخطأ، أعد ضبط بيانات النسخة التجريبية. نحتفظ بنسخة احتياطية أولاً." : "If it keeps happening, reset the demo data. A backup copy is kept first."}</p><button class="btn sm" data-act="crash" data-arg="reset">${a ? "إعادة ضبط بيانات التجربة" : "Reset demo data"}</button></details>
    <p class="small muted ltr" style="margin-top:12px">${esc(String(err && err.message || err).slice(0, 140))}</p></main></div>`;
}
function crashAct(arg) {
  if (arg === "back") { history.back(); setTimeout(() => location.reload(), 150); }
  if (arg === "home") { location.hash = homeRoute(); location.reload(); }
  if (arg === "reload") location.reload();
  if (arg === "reset") { try { localStorage.setItem(KEY + "-backup", localStorage.getItem(KEY) || ""); localStorage.removeItem(KEY); } catch {} location.hash = ""; location.reload(); }
}
addEventListener("unhandledrejection", (e) => { console.warn("UNYDE:", e.reason); });

/* animated numbers when a page opens */
const CNTSEL = ".lbl b, .stat b, .grp-n > b, .count b, .rc-big, .wi-b b.num";
function countUp(root) {
  if (reduced()) return;
  const els = [...root.querySelectorAll(CNTSEL)].filter((e) => /^\d{1,4}%?$/.test(e.textContent.trim()) && !e.dataset.counted);
  if (!els.length) return;
  const items = els.map((e) => { const m = e.textContent.trim().match(/^(\d+)(%?)$/); e.dataset.counted = "1"; return { e, to: +m[1], pc: m[2] }; }).filter((x) => x.to > 1);
  const t0 = performance.now(), dur = 700, dig = (s) => (ar() && S.digits === "arab" ? s.replace(/\d/g, (d) => AD[d]) : s);
  const step = (now) => { const k = Math.min(1, (now - t0) / dur), ez = 1 - Math.pow(1 - k, 3); for (const x of items) x.e.textContent = dig(Math.round(x.to * ez) + x.pc); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

/* buttons press in and bounce back, with a light tap on phones */
document.addEventListener("pointerdown", (e) => {
  const b = e.target.closest(".btn, .chip, .tool, .nav, .bottom a, .bn-create, .hchip, .wopt");
  if (!b || b.disabled) return;
  b.classList.remove("pressed"); void b.offsetWidth; b.classList.add("pressed");
  if (e.pointerType === "touch") haptic(6);
}, { passive: true });
document.addEventListener("animationend", (e) => { if (e.animationName === "press") e.target.classList.remove("pressed"); });

/* a slow field of stars behind the dark theme */
let STARS = null;
function starsOn() { return S.entered && S.stars && isDark() && !reduced() && !document.documentElement.dataset.present; }
function stars() {
  if (!starsOn()) { if (STARS) { cancelAnimationFrame(STARS.raf); STARS.cv.remove(); STARS = null; } return; }
  if (STARS) return;
  const cv = document.createElement("canvas"); cv.id = "stars"; cv.setAttribute("aria-hidden", "true"); document.body.prepend(cv);
  const x = cv.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1);
  const size = () => { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; };
  size(); addEventListener("resize", size);
  const pts = Array.from({ length: Math.round(Math.min(90, (innerWidth * innerHeight) / 16000)) }, () => ({ x: Math.random(), y: Math.random(), r: 0.4 + Math.random() * 1.3, p: Math.random() * 6.28, s: 0.3 + Math.random() * 0.7, c: Math.random() < 0.3 ? "99,167,212" : "227,241,248" }));
  let last = 0;
  const draw = (now) => {
    STARS.raf = requestAnimationFrame(draw);
    if (document.hidden || now - last < 40) return; last = now;
    x.clearRect(0, 0, cv.width, cv.height);
    for (const q of pts) { q.y -= 0.00004 * q.s; if (q.y < 0) q.y = 1; const a = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(now / 1400 * q.s + q.p)); x.beginPath(); x.fillStyle = `rgba(${q.c},${a.toFixed(3)})`; x.arc(q.x * cv.width, q.y * cv.height, q.r * dpr, 0, 6.283); x.fill(); }
  };
  STARS = { cv, raf: requestAnimationFrame(draw) };
}

/* one template for every image you share */
async function shareImage({ file, kicker, title, lines = [], foot }) {
  try { await document.fonts?.ready; } catch {}
  const W = 1200, H = 630, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const x = cv.getContext("2d");
  const bg = x.createLinearGradient(0, 0, W, H); bg.addColorStop(0, "#13263B"); bg.addColorStop(1, "#02060A"); x.fillStyle = bg; x.fillRect(0, 0, W, H);
  const gl = x.createRadialGradient(W * 0.82, H * 0.1, 10, W * 0.82, H * 0.1, 520); gl.addColorStop(0, "rgba(99,167,212,.38)"); gl.addColorStop(1, "rgba(99,167,212,0)"); x.fillStyle = gl; x.fillRect(0, 0, W, H);
  x.strokeStyle = "rgba(99,167,212,.55)"; x.lineWidth = 3; x.beginPath(); x.ellipse(W * 0.5, H + 520, W * 0.9, 640, 0, Math.PI, 2 * Math.PI); x.stroke();
  const hz = x.createLinearGradient(0, 0, W, 0); hz.addColorStop(0, "#E3F1F8"); hz.addColorStop(1, "#63A7D4");
  const rtl = ar(), X = rtl ? W - 80 : 80, font = (w, s) => `${w} ${s}px Montserrat, "Readex Pro", "IBM Plex Sans Arabic", sans-serif`;
  x.direction = "ltr"; x.textAlign = rtl ? "right" : "left"; x.fillStyle = "#FFFFFF"; x.font = font(700, 30); x.fillText("U N Y D E", X, 92);
  x.fillStyle = hz; x.fillRect(rtl ? W - 80 - 120 : 80, 112, 120, 4);
  x.direction = rtl ? "rtl" : "ltr"; x.fillStyle = "#63A7D4"; x.font = font(600, 28); x.fillText(kicker, X, 190);
  x.fillStyle = "#FFFFFF"; x.font = font(700, 62);
  const words = String(title).split(/\s+/), out = []; let ln = "";
  for (const w of words) { const tst = ln ? ln + " " + w : w; if (x.measureText(tst).width > W - 160 && ln) { out.push(ln); ln = w; } else ln = tst; } out.push(ln);
  out.slice(0, 3).forEach((l, i) => x.fillText(l, X, 275 + i * 76));
  x.font = font(500, 28); x.fillStyle = "#E3F1F8"; lines.slice(0, 2).forEach((l, i) => x.fillText(l, X, 300 + Math.min(out.length, 3) * 76 + i * 40));
  x.font = font(500, 22); x.fillStyle = "rgba(227,241,248,.75)"; x.fillText(foot, X, H - 50);
  cv.toBlob((b) => { if (!b) { toast(t("share.fail")); return; } const u = URL.createObjectURL(b), l = document.createElement("a"); l.href = u; l.download = file; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast(t("share.done")); }, "image/png");
}
function shareBadge(id) {
  if (!S.badges[id]) return;
  shareImage({ file: "unyde-badge.png", kicker: t("q7.badgeK"), title: t("badge.n." + id), lines: [t("badge.h." + id), S.name], foot: t("q7.shareFoot") });
}

/* presentation mode: the page alone, larger, for a screen in a room */
function present(on) {
  const root = document.documentElement;
  if (on) { root.dataset.present = "1"; try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch {} toast(t("q7.presentOn")); }
  else { delete root.dataset.present; try { if (document.fullscreenElement) document.exitFullscreen?.(); } catch {} }
  stars(); render();
}
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && document.documentElement.dataset.present) present(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && document.documentElement.dataset.present && !MODAL) present(false); });
const presentBtn = () => `<button class="btn icon ghost top-present" data-act="present" aria-label="${esc(t("q7.present"))}" title="${esc(t("q7.present"))}">${ic("presentation")}</button>`;
const presentExit = () => (document.documentElement.dataset.present ? `<button class="btn present-exit" data-act="present" data-arg="off">${ic("minimize-2")}${t("q7.presentOff")}</button>` : "");

/* what works offline */
function offlineModal() {
  const ok = t("q7.offOk"), no = t("q7.offNo");
  return dialog("of", t("q7.offT"), `<p class="muted">${t("q7.offB")}</p><ul class="offl">${ok.map((x) => `<li class="ok">${ic("check")}<span>${x}</span></li>`).join("")}${no.map((x) => `<li>${ic("cloud-off")}<span>${x}</span></li>`).join("")}</ul>`, `<button class="btn primary" data-act="closemodal">${t("course.close")}</button>`);
}
addEventListener("online", () => { if (S.entered) toast(t("q7.backOnline")); });

function act7(a, arg) {
  switch (a) {
    case "crash": crashAct(arg); return true;
    case "present": present(arg !== "off" && !document.documentElement.dataset.present); return true;
    case "sharebadge": shareBadge(arg); return true;
    case "offinfo": MODAL = { kind: "offinfo" }; render(); return true;
  }
  return false;
}
function change7(el) {
  const k = el.dataset.set;
  if (k === "uicons" || k === "stars") { S[k] = el.checked; save(); render(); stars(); return true; }
  return false;
}
