/* UNYDE interactive prototype v7 — part 5 of 6: v3 tools: moderation, command palette, onboarding, path, exam night, cards, CV, rooms, partners, market, events, projects, gestures.
 * Plain scripts that share one global scope, loaded in order by index.html (core → views → design → flow → tools → main).
 * Reads demo data from window.UNYDE_DATA and text from window.UNYDE_I18N. All state stays in this browser (localStorage). */
/* ── v3: shared helpers ─────────────────────────────────────────────────── */
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function streak() { let n = 0; const d = new Date(); if (!S.days.includes(dayKey(d))) d.setDate(d.getDate() - 1); while (S.days.includes(dayKey(d))) { n++; d.setDate(d.getDate() - 1); } return n; }
const locale = () => (ar() ? "ar-JO-u-nu-latn" : "en-GB");
function dateAt(inDays, hm = "09:00") { const d = new Date(); d.setDate(d.getDate() + inDays); d.setHours(+hm.slice(0, 2), +hm.slice(3, 5), 0, 0); return d; }
const DTF = new Map(), DTF0 = { weekday: "short", day: "numeric", month: "short" };
const fmtDate = (d, o = DTF0) => { const k = locale() + JSON.stringify(o); let f = DTF.get(k); if (!f) DTF.set(k, (f = new Intl.DateTimeFormat(locale(), o))); return f.format(d); }; // v7: formatters are cached (were rebuilt on every call)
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
  add("act", "presentation", t("q7.present"), t("cmd.actions"), `data-act="present"`);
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
  if (!spec().courses.some((c) => !ds.has(c))) return `<div class="page-h"><div><h1>${t("path.title")}</h1></div></div><div class="card empty">${mascot("path")}<h3>${t("path.done")}</h3></div>`;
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
    ${cur ? `<div class="flash-wrap"><button class="flash ${FLIP ? "flip" : ""}" data-act="flip" aria-pressed="${FLIP}">
        <span class="face fr" aria-hidden="${FLIP}"><small class="ltr">${cur.c}</small><b>${esc(face.front)}</b><em>${t("cards.flip")}</em></span>
        <span class="face bk" aria-hidden="${!FLIP}"><small class="ltr">${cur.c}</small><b>${esc(face.back)}</b><span>${esc(face.expl)}</span></span></button>
      <p class="muted small" style="text-align:center">${t("cards.left", { n: q.queue.length })} · ${t("cards.from", { c: esc(cname(cur.c)) })}</p>
      ${FLIP ? `<div class="rate">${[["again", "rotate-ccw"], ["hard", "turtle"], ["good", "thumbs-up"], ["easy", "zap"]].map(([g, i]) => `<button class="btn r-${g}" data-act="rate" data-arg="${cur.id}|${g}">${ic(i)}${t("cards." + g)}</button>`).join("")}</div>` : `<div class="rate one"><button class="btn primary" data-act="flip">${ic("eye")}${t("cards.show")}</button></div>`}</div>`
      : `<div class="card empty">${mascot("done")}<h3>${t("cards.doneT")}</h3><p>${t("cards.doneB")}</p></div>`}`;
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
      <div class="stack">${r.members.slice(0, 4).map((m) => av(m, "sm")).join("")}<span class="muted small">${t("rooms.members", { n: r.members.length })}</span></div></a>`).join("")}</div>` : `<div class="card empty">${mascot("chat")}<p>${t("rooms.empty")}</p></div>`}`;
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
  if (!pt.on) return head + `<section class="card empty">${mascot("chat")}<h3>${t("partners.off")}</h3><p style="max-width:460px">${t("partners.offB")}</p><button class="btn primary" data-act="pton">${ic("check")}${t("partners.on")}</button></section>`;
  const matches = Object.entries(D.avail).filter(([, a]) => a.courses.includes(pt.course)).map(([id, a]) => [id, a.slots.filter((s) => pt.slots.includes(s))]).filter(([, sh]) => sh.length);
  return head + `<div class="grid g-dash">
    <section class="card"><label class="lab" for="pt-course">${t("partners.course")}</label><select class="input" id="pt-course" data-pt="course" style="margin:8px 0 18px">${cs.map((c) => `<option value="${c}" ${pt.course === c ? "selected" : ""}>${c} · ${esc(cname(c))}</option>`).join("")}</select>
      <span class="lab">${t("partners.slots")}</span><div class="slots" role="group">${[0, 1, 2, 3, 4].map((d) => `<div class="sday"><small>${t("partners.days")[d]}</small>${["m", "a", "e"].map((p) => `<button class="slot" data-act="ptslot" data-arg="${d}${p}" aria-pressed="${pt.slots.includes(d + p)}" aria-label="${esc(slotLabel(d + p))}">${t("partners.parts." + p)}</button>`).join("")}</div>`).join("")}</div>
      <p class="note" style="margin-top:12px">${ic("shield-check")}<span>${t("partners.offB")}</span></p></section>
    <section><h2 class="mb">${t("partners.matches")}</h2>${matches.length ? `<div class="list">${matches.map(([id, sh]) => `<div class="card match">${av(id)}<div class="grow"><a href="#u-${id}"><b>${esc(pname(id))}</b></a><small class="muted">${esc(L(D.people[id].title))}</small><div class="chips" style="margin-top:6px">${sh.map((s) => `<span class="tag ok">${esc(slotLabel(s))}</span>`).join("")}</div></div>${canMessage(id) ? `<button class="btn sm primary" data-act="dm" data-arg="${id}">${ic("message-circle")}${t("partners.msg")}</button>` : ""}</div>`).join("")}</div>` : `<div class="card empty">${mascot("search")}<p>${t("partners.none")}</p></div>`}</section></div>`;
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
          <button class="btn sm ghost" data-act="ics" data-arg="${e.id}">${ic("download")}${t("events.ics")}</button></div></div></article>`; }).join("")}</div>` : `<div class="card empty">${mascot("empty")}<p>${t("events.none")}</p></div>`}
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
  if (k === "offinfo") return offlineModal();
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
  if (act7(a, arg) || act6(a, arg, c, x) || act5(a, arg, c, x) || act3(a, arg, c, x)) return;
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
