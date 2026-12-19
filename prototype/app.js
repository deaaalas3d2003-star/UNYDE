/*
 * UNYDE interactive prototype. Plain script, no build step.
 * Reads demo data from window.UNYDE_DATA and text from window.UNYDE_I18N.
 * All state stays in this browser (localStorage); nothing is sent anywhere.
 */
{
const D = window.UNYDE_DATA, I = window.UNYDE_I18N, C = D.courses;
const KEY = "unyde-demo-v1";
const app = document.getElementById("app");

/* ── state ─────────────────────────────────────────────────────────────── */
function fresh(lang) {
  return {
    entered: false, lang: lang || "ar", name: "Demo Student", spec: "hm", year: 3,
    done: { hm: [...D.specs.hm.completed], ba: [...D.specs.ba.completed] },
    recent: [], chats: {}, read: [], aiLang: "auto",
    notif: { inapp: true, email: true, push: false }
  };
}
let S = fresh();
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.done) S = { ...fresh(), ...s }; } catch {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }

// view-only state (not saved)
let DRAWER = null, FILTER = "all", PLANVIEW = "map", CF = "all", SQ = "", EDIT = false, NOTIF = false;
let MODAL = null; // {kind:"file", id, page} | {kind:"reset"}
const CHAT = {}, DRAFT = {}, P = {}, MATCH = {};
const Z = { x: 0, y: 0, k: 1, key: "" };

/* ── helpers ───────────────────────────────────────────────────────────── */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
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
const L = (o) => o[S.lang];
const levelName = () => t("yearOrdinal")[S.year - 1];
const initials = (n) => n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "U";
const lc = (c) => c.toLowerCase();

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

function toast(msg) {
  document.querySelector(".toast")?.remove();
  const el = document.createElement("div");
  el.className = "toast"; el.setAttribute("role", "status"); el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

function ring(pct, size = 132, stroke = 12, color = "var(--ok)", track = "rgb(255 255 255/.12)") {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return `<svg viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${stroke}"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${(c * pct) / 100} ${c}"/></svg>`;
}

const LOGO = `<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#5546E8"/><path d="M10 9v8a6 6 0 0 0 12 0V9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M23.5 4.5l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1z" fill="#C9C3FF"/></svg>`;
const logo = (href = "#home") => `<a class="logo" href="${href}" aria-label="UNYDE">${LOGO}<span>UNYDE</span></a>`;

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
  const m = h.match(/^course-([a-z]+\d+)(?:-(materials|ai|practice))?$/);
  if (m) {
    const code = m[1].toUpperCase();
    if (C[code] && spec().courses.includes(code)) return { v: "course", code, tab: m[2] || "overview" };
    return { v: "courses" };
  }
  if (["home", "plan", "courses", "search", "profile", "prefs"].includes(h)) return { v: h };
  return { v: "home" };
}
const go = (h) => { if (location.hash === "#" + h) render(); else location.hash = h; };

/* ── landing ───────────────────────────────────────────────────────────── */
function preview() {
  const cols = [[["U103", "d"], ["F101", "d"], ["F103", "d"]], [["F104", "d"], ["HM201", "d"], ["HM202", "d"]], [["HM301", "o"], ["HM302", "o"], ["HM305", "o"]], [["HM401", "l"], ["HM403", "l"]]];
  const fill = { d: "#123B35", o: "#20205A", l: "#1A2443" }, stroke = { d: "#159B70", o: "#8174F2", l: "#3B4870" }, txt = { d: "#7FE0BF", o: "#C9C3FF", l: "#6E7A9C" };
  const pos = {}; let nodes = "", edges = "";
  cols.forEach((col, i) => col.forEach(([c, s], j) => {
    const x = 20 + i * 150, y = 40 + j * 78 + (3 - col.length) * 39;
    pos[c] = { x, y, s };
    nodes += `<rect x="${x}" y="${y}" width="120" height="52" rx="12" fill="${fill[s]}" stroke="${stroke[s]}" stroke-width="1.5" ${s === "l" ? 'stroke-dasharray="4 4"' : ""}/><text x="${x + 12}" y="${y + 22}" font-size="11" font-weight="700" fill="${txt[s]}" font-family="Inter,sans-serif">${c}</text><rect x="${x + 12}" y="${y + 31}" width="${70 + ((i * 13 + j * 17) % 26)}" height="6" rx="3" fill="${txt[s]}" opacity=".45"/>`;
  }));
  const links = [["U103", "F104"], ["F101", "HM201"], ["HM201", "HM202"], ["F103", "HM301"], ["HM201", "HM301"], ["HM202", "HM302"], ["F104", "HM302"], ["HM201", "HM305"], ["HM301", "HM401"], ["HM302", "HM401"], ["HM302", "HM403"], ["HM305", "HM403"]];
  for (const [a, b] of links) {
    const p = pos[a], q = pos[b], sx = p.x + 120, sy = p.y + 26, tx = q.x, ty = q.y + 26, m = (sx + tx) / 2;
    edges += `<path d="M${sx} ${sy}C${m} ${sy} ${m} ${ty} ${tx} ${ty}" fill="none" stroke="${p.s === "d" ? "#159B70" : "#3B4870"}" stroke-width="1.6" opacity=".8"/>`;
  }
  const head = [1, 2, 3, 4].map((n, i) => `<text x="${20 + i * 150}" y="24" font-size="11" fill="#8F9AB8" font-family="Inter,'IBM Plex Sans Arabic',sans-serif">${esc(t("year", { n }))}</text>`).join("");
  return `<svg viewBox="0 0 600 290" style="direction:ltr" role="img" aria-label="${esc(t("landing.previewLabel"))}">${head}${edges}${nodes}</svg>`;
}

function landing() {
  const f = [["map", "f1"], ["folder-open", "f2"], ["sparkles", "f3"], ["target", "f4"]];
  return `<div class="land">
    <header class="land-top">${logo()}<button class="btn sm" data-act="lang" aria-label="${esc(t("switchLangLabel"))}">${ic("languages")}<span>${t("switchLang")}</span></button></header>
    <section class="hero">
      <div>
        <span class="badge b-demo">${ic("flask-conical")}${t("demo")}</span>
        <h1 style="margin-top:14px">${t("landing.title")}</h1>
        <p class="lead">${t("landing.lead")}</p>
        <div class="cta"><button class="btn primary" data-act="enter">${ic("graduation-cap")}${t("landing.enter")}</button></div>
        <p class="note">${t("landing.enterNote")}</p>
      </div>
      <div class="preview">${preview()}</div>
    </section>
    <section class="feats"><div class="feats-in">${f.map(([i, k]) => `<div class="feat"><div class="ic">${ic(i)}</div><h3>${t(`landing.${k}t`)}</h3><p>${t(`landing.${k}b`)}</p></div>`).join("")}</div>
      <p class="honest">${ic("info")}<span>${t("landing.honest")}</span></p></section>
    <footer class="land-foot">${t("landing.footer")} · ${t("demoBanner")}</footer>
  </div>`;
}

/* ── shell ─────────────────────────────────────────────────────────────── */
const NAV = [["home", "layout-dashboard"], ["plan", "git-fork"], ["courses", "book-open"], ["search", "search"], ["profile", "user-round"], ["prefs", "settings"]];
const navKey = (k) => (k === "prefs" ? "settings" : k);
function shell(r) {
  const cur = r.v === "course" ? "courses" : r.v;
  const unread = D.notifications.filter((n) => !S.read.includes(n.id)).length;
  const side = NAV.map(([k, i]) => `<a class="nav" href="#${k}" ${cur === k ? 'aria-current="page"' : ""}>${ic(i)}${t("nav." + navKey(k))}</a>`).join("");
  const bottom = NAV.slice(0, 5).map(([k, i]) => `<a href="#${k}" ${cur === k ? 'aria-current="page"' : ""}>${ic(i)}<span>${t(k === "plan" ? "nav.planShort" : "nav." + navKey(k))}</span></a>`).join("");
  return `<div class="shell">
    <aside class="side" aria-label="UNYDE">${logo()}${side}<div class="grow"></div>
      <a class="who" href="#profile"><span class="avatar">${esc(initials(S.name))}</span><span><b>${esc(S.name)}</b><small>${esc(specName())}</small></span></a>
      <a class="nav" href="#home" data-act="exit">${ic("log-out")}${t("nav.exit")}</a></aside>
    <div class="main">
      <header class="top">${logo()}<span class="demo">${ic("flask-conical")}${t("demo")}<span class="long">· ${t("demoBanner").split("·")[1] || ""}</span></span><div class="grow"></div>
        <button class="btn sm ghost" data-act="lang" aria-label="${esc(t("switchLangLabel"))}">${ic("languages")}<span>${t("switchLang")}</span></button>
        <div class="bell" style="position:relative"><button class="btn icon ghost" data-act="notif" aria-label="${esc(t("nav.notifications"))}" aria-expanded="${NOTIF}">${ic("bell")}</button>${unread ? '<span class="dot"></span>' : ""}${NOTIF ? notifPop() : ""}</div>
        <a class="avatar" href="#profile" aria-label="${esc(t("nav.profile"))}">${esc(initials(S.name))}</a></header>
      <main class="page" id="main">${view(r)}</main>
    </div>
    <nav class="bottom" aria-label="UNYDE">${bottom}</nav>
    ${DRAWER ? drawer(DRAWER) : ""}${MODAL ? modal() : ""}
  </div>`;
}

function notifPop() {
  const items = D.notifications.map((n) => `<button class="it ${S.read.includes(n.id) ? "" : "unread"}" data-act="note" data-arg="${n.id}"><span class="row-ic">${ic(n.icon)}</span><span>${esc(L(n))}<small>${t("notif.ago", { n: n.ago })}</small></span></button>`).join("");
  return `<div class="pop" role="dialog" aria-label="${esc(t("notif.title"))}"><div class="pop-h"><b>${t("notif.title")}</b><button class="btn sm ghost" data-act="markall">${t("notif.markAll")}</button></div>${items}<div class="foot">${t("notif.sample")}</div></div>`;
}

function view(r) {
  switch (r.v) {
    case "plan": return planView();
    case "courses": return coursesView();
    case "course": return courseView(r.code, r.tab);
    case "search": return searchView();
    case "profile": return profileView();
    case "prefs": return prefsView();
    default: return homeView();
  }
}

/* ── dashboard ─────────────────────────────────────────────────────────── */
function homeView() {
  const s = stats(), ds = doneSet();
  const open = spec().courses.filter((c) => st(c, ds) === "open");
  const next = open.map((c) => ({ c, u: dependents(c).filter((d) => st(d, ds) === "locked").length })).sort((a, b) => b.u - a.u || C[a.c].level - C[b.c].level).slice(0, 4);
  const statCard = (val, lab, sw) => `<div class="card stat"><b>${val}</b><span class="lab">${sw ? `<i class="sw" style="background:${sw}"></i>` : ""}${lab}</span></div>`;
  const cats = ["university", "faculty", "major"].map((k) => { const [d, tot] = s.by[k]; return `<div class="catrow"><span>${t("cat." + k)}</span><span class="muted small ltr">${d} / ${tot}</span><div class="bar"><i style="width:${tot ? (d / tot) * 100 : 0}%"></i></div></div>`; }).join("");
  const recent = S.recent.filter((c) => spec().courses.includes(c));
  const courseRow = (c, sub) => { const x = st(c, ds); return `<a class="row" href="#course-${lc(c)}"><span class="ic ic-${x}">${ic(stIcon[x])}</span><span class="tx"><b>${esc(cname(c))}</b><small><span class="ltr">${c}</span> · ${t("cr", { n: C[c].cr })}${sub ? " · " + sub : ""}</small></span>${ic("chevron-right")}</a>`; };
  return `
  <div class="grid" style="gap:16px">
    <section class="card welcome">
      <div><h1>${t("home.hello", { name: esc(S.name) })}</h1><p>${t("home.sub", { spec: esc(specName()), year: levelName() })}</p>
        <div class="meta"><span>${esc(L(D.university))}</span><span>${esc(L(D.faculty))}</span><span>${t("demo")}</span></div></div>
      <div class="ring">${ring(s.pct)}<div class="lbl"><b>${s.pct}%</b><small>${t("home.progress")}</small></div></div>
    </section>
    <div class="grid g-stats">
      ${statCard(s.n.done, t("home.statDone"), "var(--ok)")}${statCard(s.n.open, t("home.statOpen"), "var(--accent)")}${statCard(s.n.locked, t("home.statLocked"), "var(--lock)")}${statCard(levelName(), t("home.statLevel"))}
    </div>
    <div class="grid g-dash">
      <section class="card"><div class="card-h"><h2>${t("home.progress")}</h2><span class="muted small">${t("home.progressOf", { done: s.doneCr, total: s.total })}</span></div>
        <div class="bar" style="height:14px;margin-bottom:8px"><i style="width:${s.pct}%"></i></div>
        <p class="muted small" style="margin-bottom:20px">${t("home.remaining", { n: s.total - s.doneCr })}</p>
        <h3 style="margin-bottom:12px">${t("home.byCat")}</h3>${cats}
        <p class="note">${ic("calculator")}${t("home.calc")}</p></section>
      <section class="card"><div class="card-h"><h2>${t("home.next")}</h2><a class="btn sm ghost" href="#plan">${t("nav.plan")}</a></div>
        <div class="list">${next.map(({ c, u }) => courseRow(c, u ? t("home.nextWhy", { n: u }) : t("home.nextWhyNone"))).join("") || `<p class="muted">${t("courses.empty")}</p>`}</div></section>
    </div>
    <div class="grid g-dash">
      <section class="card"><div class="card-h"><h2>${t("home.recent")}</h2></div>
        ${recent.length ? `<div class="list">${recent.map((c) => courseRow(c)).join("")}</div>` : `<div class="empty"><div class="ic">${ic("history")}</div><p>${t("home.recentEmpty")}</p></div>`}</section>
      <section class="card"><div class="card-h"><h2>${t("home.quick")}</h2></div>
        <div class="quick">
          <a href="#plan">${ic("git-fork")}${t("home.qPlan")}</a>
          <a href="#course-${lc(next[0]?.c || open[0] || spec().courses[0])}-ai">${ic("sparkles")}${t("home.qAsk")}</a>
          <a href="#course-${lc(practiceCourse())}-practice">${ic("target")}${t("home.qPractice")}</a>
          <a href="#search">${ic("search")}${t("home.qSearch")}</a>
        </div></section>
    </div>
  </div>`;
}
const practiceCourse = () => Object.keys(D.questions).find((c) => spec().courses.includes(c)) || spec().courses[0];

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
      <span class="cd">${ic(stIcon[x])}<span class="ltr">${c}</span><span>· ${t("cr", { n: C[c].cr })}</span>${isElective(c) ? `<span>· ${t("req.elective")}</span>` : ""}</span><span class="nm">${esc(cname(c))}</span></button>`;
  }).join("");
  const hd = heads.map((h) => `<div class="colh" style="left:${h.x}px;top:14px">${t("yearOrdinal")[h.lv - 1]}</div>`).join("");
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
  const x = st(c, ds);
  const inner = `<span style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span class="muted small ltr" style="font-weight:600">${c}</span>${badge(x)}</span><span class="t">${esc(cname(c))}</span><span class="m"><span>${t("credits", { n: C[c].cr })}</span><span>·</span><span>${t("catShort." + C[c].cat)}</span>${isElective(c) ? `<span>·</span><span>${t("req.elective")}</span>` : ""}</span>`;
  return act ? `<button class="ccard s-${x}" data-act="${act}" data-arg="${c}">${inner}</button>` : `<a class="ccard s-${x}" href="#course-${lc(c)}">${inner}</a>`;
}

/* course detail pieces, shared by the drawer and the course page */
function prereqBlock(c, ds) {
  const pre = C[c].pre || [];
  const pill = (p) => { const x = st(p, ds); return `<button class="pill" data-act="node" data-arg="${p}"><span class="ic-${x}" style="border-radius:7px;padding:4px;display:grid">${ic(stIcon[x])}</span><span class="grow">${esc(cname(p))} <span class="muted small ltr">${p}</span></span>${ic("chevron-right")}</button>`; };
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

function drawer(c) {
  const ds = doneSet(), x = st(c, ds);
  return `<div class="scrim" data-act="closedrawer"></div>
  <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="dr-t">
    <div class="drawer-h"><div class="grow"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="badge b-plain ltr">${c}</span>${badge(x)}</div><h2 id="dr-t" style="margin-top:10px">${esc(cname(c))}</h2></div>
      <button class="btn icon ghost" data-act="closedrawer" aria-label="${esc(t("course.close"))}">${ic("x")}</button></div>
    <div class="drawer-b">
      <div class="kv"><div><small>${t("profile.level")}</small><b>${t("yearOrdinal")[C[c].level - 1]}</b></div><div><small>${t("catShort." + C[c].cat)}</small><b>${t("credits", { n: C[c].cr })}</b></div><div><small>${t("course.chapters")}</small><b>${C[c].ch.length}</b></div></div>
      <p>${esc(cdesc(c))}</p>
      ${prereqBlock(c, ds)}
      <div class="sect"><h3>${t("course.chapters")}</h3>${chaptersList(c)}</div>
      ${toggleBlock(c, ds)}
    </div>
    <div class="drawer-f"><a class="btn primary" href="#course-${lc(c)}">${ic("book-open")}${t("course.open")}</a><a class="btn" href="#course-${lc(c)}-materials">${ic("folder-open")}${t("course.materials")}</a><a class="btn" href="#course-${lc(c)}-ai">${ic("sparkles")}${t("course.ai")}</a><a class="btn" href="#course-${lc(c)}-practice">${ic("target")}${t("course.practice")}</a></div>
  </aside>`;
}

/* ── courses ───────────────────────────────────────────────────────────── */
function coursesView() {
  const ds = doneSet(), s = stats();
  const tabs = ["all", "open", "done", "locked"].map((f) => `<button class="chip" data-act="cf" data-arg="${f}" aria-pressed="${CF === f}">${f === "all" ? t("plan.filterAll") : t("status." + f)} <span class="muted">${f === "all" ? spec().courses.length : s.n[f]}</span></button>`).join("");
  const cs = spec().courses.filter((c) => CF === "all" || st(c, ds) === CF);
  return `<div class="page-h"><div><h1>${t("courses.title")}</h1><p>${t("courses.sub")}</p></div></div>
    <div class="filters" role="group" style="margin-bottom:16px">${tabs}</div>
    ${cs.length ? `<div class="cgrid">${cs.map((c) => ccard(c, ds)).join("")}</div>` : `<div class="empty">${t("courses.empty")}</div>`}`;
}

/* ── course page ───────────────────────────────────────────────────────── */
function courseView(c, tab) {
  const ds = doneSet(), x = st(c, ds);
  const tabs = [["overview", "", "info"], ["materials", "-materials", "folder-open"], ["ai", "-ai", "sparkles"], ["practice", "-practice", "target"]]
    .map(([k, suf, i]) => `<a href="#course-${lc(c)}${suf}" ${tab === k ? 'aria-current="page"' : ""}>${ic(i)}${t("course." + k)}</a>`).join("");
  let body = "";
  if (tab === "materials") body = materialsTab(c);
  else if (tab === "ai") body = aiTab(c);
  else if (tab === "practice") body = practiceTab(c);
  else body = `<div class="grid g-dash">
      <section class="card"><h2 style="margin-bottom:10px">${t("course.overview")}</h2><p>${esc(cdesc(c))}</p>
        <div class="kv" style="margin:18px 0"><div><small>${t("profile.level")}</small><b>${t("yearOrdinal")[C[c].level - 1]}</b></div><div><small>${t("catShort." + C[c].cat)}</small><b>${t("credits", { n: C[c].cr })}</b></div><div><small>${t("req.compulsory")} / ${t("req.elective")}</small><b>${isElective(c) ? t("req.elective") : t("req.compulsory")}</b></div></div>
        <h3 style="margin-bottom:10px">${t("course.chapters")}</h3>${chaptersList(c)}
        <div class="quick" style="margin-top:20px"><a href="#course-${lc(c)}-materials">${ic("folder-open")}${t("course.materials")}<span class="muted small">${t("course.filesCount", { n: files(c).length })}</span></a><a href="#course-${lc(c)}-ai">${ic("sparkles")}${t("course.ai")}</a></div></section>
      <section class="card" style="display:flex;flex-direction:column;gap:18px">${prereqBlock(c, ds)}${toggleBlock(c, ds)}</section></div>`;
  return `<a class="crumb" href="#plan">${ic("arrow-left")}${t("nav.plan")}</a>
    <div class="chead"><div><div class="m" style="margin:0 0 8px"><span class="badge b-plain ltr">${c}</span>${badge(x)}</div><h1>${esc(cname(c))}</h1>
      <div class="m"><span class="muted">${t("credits", { n: C[c].cr })}</span><span class="muted">·</span><span class="muted">${t("cat." + C[c].cat)}</span></div></div></div>
    <nav class="tabs" aria-label="${esc(cname(c))}">${tabs}</nav>${body}`;
}

function materialsTab(c) {
  const all = files(c), sel = MATCH[c] ?? "all";
  const chips = `<button class="chip" data-act="match" data-arg="${c}|all" aria-pressed="${sel === "all"}">${t("mat.allChapters")}</button>` + C[c].ch.map((_, i) => `<button class="chip" data-act="match" data-arg="${c}|${i}" aria-pressed="${String(sel) === String(i)}">${t("course.chapter", { n: i + 1 })}</button>`).join("");
  const groups = C[c].ch.map((_, i) => i).filter((i) => sel === "all" || String(sel) === String(i)).map((i) => `<div class="chgroup"><h3><span class="badge b-plain">${t("course.chapter", { n: i + 1 })}</span>${esc(chname(c, i))}</h3><div class="files">${all.filter((f) => f.i === i).map((f) => `
      <div class="file"><span class="ft ${f.type}">${ftLabel[f.type]}</span><span class="tx"><b>${esc(fileTitle(f))}</b><small>${fileMeta(f)}</small></span>
      <span class="acts"><button class="btn sm" data-act="file" data-arg="${f.id}">${ic("eye")}${t("mat.openFile")}</button><button class="btn sm ghost" data-act="askfile" data-arg="${f.id}">${ic("sparkles")}${t("mat.askAbout")}</button></span></div>`).join("")}</div></div>`).join("");
  return `<div class="plan-tools"><div class="filters" role="group" aria-label="${esc(t("mat.filter"))}">${chips}</div><button class="btn sm" data-act="upload">${ic("upload")}${t("mat.upload")}</button></div>
    <p class="note">${ic("info")}${t("mat.preview")}</p>${groups}`;
}

function modal() {
  if (MODAL.kind === "reset") return `<div class="modal" data-act="closemodal"><div class="sheet sm dialog" role="alertdialog" aria-modal="true" aria-labelledby="rs-t" data-stop="1"><div class="sheet-b" style="background:var(--surface)"><h2 id="rs-t">${t("set.resetQ")}</h2><p>${t("set.resetB")}</p></div><div class="sheet-f" style="justify-content:flex-end"><button class="btn" data-act="closemodal">${t("set.cancel")}</button><button class="btn primary" data-act="doreset">${t("set.confirm")}</button></div></div></div>`;
  const f = fileById(MODAL.id), pages = f.type === "pdf" ? 3 : f.type === "ppt" ? 3 : 1, pg = MODAL.page;
  const wide = f.type === "ppt";
  const lines = (n, w) => Array.from({ length: n }, (_, i) => `<div class="ln" style="width:${w - ((i * 17) % 30)}%"></div>`).join("");
  const page = pg === 1
    ? `<span class="stamp">${t("demo")}</span><h2>${esc(fileTitle(f))}</h2><p style="color:#667085">${esc(cname(f.code))} · <span class="ltr">${f.code}</span></p>${lines(wide ? 2 : 5, 96)}<div class="fig">${ic(wide ? "presentation" : "file-text")}</div>${wide ? "" : lines(4, 90)}`
    : `<span class="stamp">${t("demo")}</span><h2 style="font-size:18px">${esc(chname(f.code, f.i))} · ${pg}</h2>${lines(wide ? 3 : 7, 95)}${pg === 2 ? `<div class="fig">${ic("bar-chart-3")}</div>` : lines(5, 85)}`;
  return `<div class="modal" data-act="closemodal"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="fv-t" data-stop="1">
    <div class="sheet-h"><span class="ft ${f.type}" style="width:36px;height:42px;border-radius:8px;display:grid;place-items:center;color:#fff;font-size:10px;font-weight:800">${ftLabel[f.type]}</span><div class="grow"><b id="fv-t">${esc(fileTitle(f))}</b><small>${fileMeta(f)}</small></div><button class="btn icon ghost" data-act="closemodal" aria-label="${esc(t("course.close"))}">${ic("x")}</button></div>
    <div class="sheet-b"><div class="paper ${wide ? "wide" : ""}">${page}</div><p class="note" style="justify-content:center;margin-top:14px">${ic("info")}${t("mat.preview")}</p></div>
    <div class="sheet-f"><div style="display:flex;align-items:center;gap:8px">${pages > 1 ? `<button class="btn icon sm" data-act="fpage" data-arg="-1" ${pg === 1 ? "disabled" : ""} aria-label="${esc(t("mat.prev"))}">${ic("chevron-left")}</button><span class="muted small">${t("mat.page", { n: pg, total: pages })}</span><button class="btn icon sm" data-act="fpage" data-arg="1" ${pg === pages ? "disabled" : ""} aria-label="${esc(t("mat.next"))}">${ic("chevron-right")}</button>` : ""}</div>
      <button class="btn primary sm" data-act="askfile" data-arg="${f.id}">${ic("sparkles")}${t("mat.askAbout")}</button></div>
  </div></div>`;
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
          ? `<div class="msg bot"><span class="av">${ic("sparkles")}</span><div class="bub"><span class="typing" aria-label="${esc(t("ai.thinking"))}"><i></i><i></i><i></i></span> <span class="muted small">${t("ai.thinking")}</span></div></div>`
          : `<div class="msg bot"><span class="av">${ic("sparkles")}</span><div><div class="bub">${esc(m.text).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")}<div class="srcs"><span class="lab">${ic("book-marked")}${t("ai.sources")} · ${t("ai.sourceNote")}</span>${m.src.map((id, i) => `<button class="src" data-act="file" data-arg="${id}"><b>[${i + 1}]</b>${esc(fileTitle(fileById(id)))}</button>`).join("")}</div></div></div></div>`).join("")
    : `<div class="empty" style="margin:auto"><div class="ic">${ic("sparkles")}</div><h3>${t("ai.emptyT", { course: esc(cname(c)) })}</h3><p style="max-width:440px">${t("ai.emptyB")}</p><p class="small" style="margin-top:6px">${t("ai.suggested")}</p>
        <div class="sugs">${sugg.map((q) => `<button data-act="sug" data-arg="${esc(q)}">${esc(q)}</button>`).join("")}</div></div>`;
  return `<div class="chat">${list}<section class="conv" aria-label="${esc(t("ai.title"))}">
    <div class="conv-h"><b>${t("ai.title")}</b><span class="grow"></span><span class="badge b-demo">${ic("flask-conical")}${t("ai.simulated")}</span></div>
    <div class="msgs" id="msgs" aria-live="polite">${msgs}</div>
    <form class="composer" data-form="chat" data-arg="${c}"><label class="sr" for="composer">${t("ai.placeholder")}</label><textarea id="composer" rows="1" placeholder="${esc(t("ai.placeholder"))}">${esc(DRAFT[c] || "")}</textarea><button class="btn primary icon" type="submit" aria-label="${esc(t("ai.send"))}">${ic("send-horizontal")}</button></form>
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
    if (k < 0) k = 0;
    const reply = t("ai.reply", { q: text, course: cname(c, lang), ch: chname(c, k, lang) }, lang);
    Object.assign(pending, { pending: false, text: reply, src: [`${c}~${k}~pdf`, `${c}~${k}~sum`] });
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
    <div class="sugs">${Object.keys(D.questions).filter((q) => spec().courses.includes(q)).map((q) => `<a class="btn sm" href="#course-${lc(q)}-practice">${esc(cname(q))}</a>`).join("")}</div></div></div>`;
  const p = (P[c] ??= { step: "setup", chs: [], d: "any", type: "any", n: 5 });
  if (p.step === "q") return questionView(c, p);
  if (p.step === "done") return resultView(c, p);
  const chip = (key, val, label, extra = "") => `<button type="button" class="chip" data-act="propt" data-arg="${c}|${key}|${val}" aria-pressed="${key === "chs" ? (val === "all" ? p.chs.length === 0 : p.chs.includes(+val)) : String(p[key]) === String(val)}" ${extra}>${label}</button>`;
  return `<section class="card" style="max-width:820px">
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
  return `<section class="card" style="max-width:820px">
    <div class="card-h"><span class="muted">${t("pr.q", { n: p.i + 1, total: p.qs.length })}</span><span style="display:flex;gap:6px;flex-wrap:wrap"><span class="badge b-plain">${t("course.chapter", { n: q.ch + 1 })}</span><span class="badge b-plain">${t("pr." + q.d)}</span></span></div>
    <div class="qprog"><i style="width:${((p.i + (item.checked ? 1 : 0)) / p.qs.length) * 100}%"></i></div>
    <h2 style="font-size:20px;line-height:1.4">${esc(txt.q)}</h2>
    <div class="ans" role="group">${opts}</div>
    ${item.checked ? `<div class="expl"><b style="color:${item.pick === correct ? "var(--ok)" : "#E5484D"}">${item.pick === correct ? t("pr.correct") : t("pr.wrong")}.</b> ${esc(txt.e)}</div>` : ""}
    <div style="display:flex;justify-content:flex-end;margin-top:18px">${item.checked
      ? `<button class="btn primary" data-act="prnext" data-arg="${c}">${last ? t("pr.finish") : t("pr.next")}${ic("arrow-right")}</button>`
      : `<button class="btn primary" data-act="prcheck" data-arg="${c}" ${item.pick === null ? "disabled" : ""}>${t("pr.check")}</button>`}</div></section>`;
}
function resultView(c, p) {
  const score = p.qs.filter((x) => x.pick === D.questions[c][x.qi].a).length, pct = Math.round((score / p.qs.length) * 100);
  const rev = p.qs.map((x, i) => {
    const q = D.questions[c][x.qi], ok = x.pick === q.a, txt = qtext(c, x.qi);
    const ans = q.type === "tf" ? (q.a ? t("pr.trueL") : t("pr.falseL")) : txt.o[q.a];
    return `<div class="row"><span class="ic ${ok ? "ic-done" : "ic-locked"}">${ic(ok ? "check" : "x")}</span><span class="tx"><b>${i + 1}. ${esc(txt.q)}</b><small>${esc(ans)}</small></span></div>`;
  }).join("");
  return `<section class="card" style="max-width:820px"><div class="score"><div class="ring">${ring(pct, 110, 11, pct >= 60 ? "var(--ok)" : "var(--accent)", "var(--surface2)")}<div class="lbl"><b>${pct}%</b></div></div>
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
const norm = (s) => s.toLowerCase().normalize("NFKD").replace(/[\u064B-\u065F\u0670]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
function searchResults() {
  const q = norm(SQ.trim());
  if (!q) {
    const pop = ["HM302", "HM202", "F101"].filter((c) => spec().courses.includes(c)).map((c) => chname(c, c === "HM302" ? 3 : 0));
    return `<div class="empty"><div class="ic">${ic("search")}</div><p>${t("search.start")}</p><p class="small">${t("search.popular")}</p><div class="sugs">${pop.map((p) => `<button data-act="sq" data-arg="${esc(p)}">${esc(p)}</button>`).join("")}</div></div>`;
  }
  const ds = doneSet(), cs = [], chs = [], fs = [];
  for (const c of spec().courses) {
    if (norm(cname(c, "en") + " " + cname(c, "ar") + " " + c).includes(q)) cs.push(c);
    C[c].ch.forEach((_, i) => { if (norm(chname(c, i, "en") + " " + chname(c, i, "ar")).includes(q)) chs.push([c, i]); });
    for (const f of files(c)) if (norm(fileTitle(f)).includes(q) && fs.length < 12) fs.push(f);
  }
  if (!cs.length && !chs.length && !fs.length) return `<div class="empty"><div class="ic">${ic("search-x")}</div><p>${t("search.none", { q: esc(SQ) })}</p></div>`;
  const sec = (title, n, body) => (n ? `<section style="margin-top:22px"><h3 style="margin-bottom:10px">${title} <span class="muted small">${n}</span></h3>${body}</section>` : "");
  return sec(t("search.courses"), cs.length, `<div class="cgrid">${cs.map((c) => ccard(c, ds)).join("")}</div>`)
    + sec(t("search.chapters"), chs.length, `<div class="list">${chs.map(([c, i]) => `<a class="row" href="#course-${lc(c)}-materials" data-act="matgo" data-arg="${c}|${i}"><span class="ic ic-open">${ic("bookmark")}</span><span class="tx"><b>${esc(chname(c, i))}</b><small>${t("course.chapter", { n: i + 1 })} · ${esc(cname(c))}</small></span>${ic("chevron-right")}</a>`).join("")}</div>`)
    + sec(t("search.materials"), fs.length, `<div class="files">${fs.map((f) => `<div class="file"><span class="ft ${f.type}">${ftLabel[f.type]}</span><span class="tx"><b>${esc(fileTitle(f))}</b><small>${esc(cname(f.code))}</small></span><span class="acts"><button class="btn sm" data-act="file" data-arg="${f.id}">${ic("eye")}${t("mat.openFile")}</button></span></div>`).join("")}</div>`);
}
function searchView() {
  return `<div class="page-h"><div><h1>${t("search.title")}</h1></div></div>
    <div class="searchbox">${ic("search")}<label class="sr" for="q">${t("search.title")}</label><input class="input" id="q" type="search" autocomplete="off" placeholder="${esc(t("search.placeholder"))}" value="${esc(SQ)}"></div>
    <div id="results">${searchResults()}</div>`;
}

/* ── profile & settings ────────────────────────────────────────────────── */
function profileView() {
  const s = stats();
  const dl = [["demoId", '<span class="ltr">2026001</span>'], ["university", esc(L(D.university))], ["faculty", esc(L(D.faculty))], ["spec", esc(specName())], ["level", levelName()], ["lang", S.lang === "ar" ? "العربية" : "English"]];
  const form = `<form class="card" data-form="profile" style="margin-top:16px"><h2 style="margin-bottom:14px">${t("profile.edit")}</h2><div class="form">
      <label for="pf-name">${t("profile.name")}<input class="input" id="pf-name" name="name" maxlength="40" required value="${esc(S.name)}"></label>
      <label for="pf-spec">${t("profile.spec")}<select class="input" id="pf-spec" name="spec">${Object.keys(D.specs).map((k) => `<option value="${k}" ${k === S.spec ? "selected" : ""}>${esc(specName(k))}</option>`).join("")}</select></label>
      <label for="pf-year">${t("profile.level")}<select class="input" id="pf-year" name="year">${[1, 2, 3, 4].map((y) => `<option value="${y}" ${y === S.year ? "selected" : ""}>${t("yearOrdinal")[y - 1]}</option>`).join("")}</select></label>
    </div><p class="note" style="margin:12px 0">${ic("info")}${t("profile.specChange")}</p>
    <div style="display:flex;gap:8px"><button class="btn primary" type="submit">${t("profile.save")}</button><button class="btn" type="button" data-act="editoff">${t("profile.cancel")}</button></div></form>`;
  return `<div class="page-h"><div><h1>${t("profile.title")}</h1></div><a class="btn sm" href="#prefs">${ic("settings")}${t("nav.settings")}</a></div>
    <section class="card"><div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin-bottom:18px"><span class="avatar lg">${esc(initials(S.name))}</span><div style="flex:1"><h2>${esc(S.name)}</h2><p class="muted">${esc(specName())} · ${levelName()}</p><span class="badge b-demo" style="margin-top:6px">${ic("flask-conical")}${t("demo")}</span></div>
      ${EDIT ? "" : `<button class="btn" data-act="editon">${ic("pencil")}${t("profile.edit")}</button>`}</div>
      <div class="dl">${dl.map(([k, v]) => `<div><small>${t("profile." + k)}</small><b>${v}</b></div>`).join("")}</div>
      <div style="margin-top:18px"><div style="display:flex;justify-content:space-between" class="small"><span>${t("home.progress")}</span><span class="muted">${t("home.progressOf", { done: s.doneCr, total: s.total })}</span></div><div class="bar" style="margin-top:8px"><i style="width:${s.pct}%"></i></div></div>
      <p class="note" style="margin-top:14px">${ic("info")}${t("profile.note")}</p></section>
    ${EDIT ? form : ""}`;
}
function prefsView() {
  const radio = (name, val, label, cur) => `<label for="${name}-${val}"><input type="radio" id="${name}-${val}" name="${name}" value="${val}" ${cur === val ? "checked" : ""} data-set="${name}">${label}</label>`;
  const tog = (k) => `<div class="switch"><label for="nt-${k}">${t("set.n" + k[0].toUpperCase() + k.slice(1).replace("app", "App"))}</label><input class="tog" type="checkbox" id="nt-${k}" data-set="notif" data-arg="${k}" ${S.notif[k] ? "checked" : ""}></div>`;
  return `<div class="page-h"><div><h1>${t("set.title")}</h1></div></div>
    <div class="grid g-2">
      <section class="card"><h2>${t("set.language")}</h2><p class="muted small" style="margin:4px 0 14px">${t("set.languageHint")}</p><div class="radios">${radio("lang", "ar", "العربية", S.lang)}${radio("lang", "en", "English", S.lang)}</div>
        <h2 style="margin-top:24px">${t("set.aiLang")}</h2><div class="radios" style="margin-top:14px">${radio("ailang", "auto", t("set.aiAuto"), S.aiLang)}${radio("ailang", "ar", "العربية", S.aiLang)}${radio("ailang", "en", "English", S.aiLang)}</div></section>
      <section class="card"><h2 style="margin-bottom:6px">${t("set.notif")}</h2>${tog("inapp")}${tog("email")}${tog("push")}<p class="note" style="margin-top:10px">${ic("info")}${t("set.nDemo")}</p></section>
      <section class="card"><h2>${t("set.about")}</h2><p class="muted" style="margin-top:8px">${t("set.aboutB")}</p></section>
      <section class="card"><h2>${t("set.reset")}</h2><p class="muted" style="margin:8px 0 14px">${t("set.resetB")}</p><button class="btn" data-act="reset">${ic("rotate-ccw")}${t("set.reset")}</button></section>
    </div>`;
}

/* ── render & interactions ─────────────────────────────────────────────── */
function render() {
  const r = parse();
  const root = document.documentElement;
  root.lang = S.lang; root.dir = I[S.lang].dir;
  if (S.entered && r.v === "course" && S.recent[0] !== r.code) { S.recent = [r.code, ...S.recent.filter((x) => x !== r.code)].slice(0, 5); save(); }
  const title = !S.entered ? "" : r.v === "course" ? cname(r.code) : t("nav." + navKey(r.v === "home" ? "home" : r.v));
  document.title = title ? `${title} · UNYDE` : "UNYDE";
  app.innerHTML = S.entered ? shell(r) : landing();
  window.lucide?.createIcons?.();
  const m = document.getElementById("msgs"); if (m) m.scrollTop = m.scrollHeight;
  if (document.getElementById("vp")) setupMap();
}

function lang(next) {
  S.lang = next || (S.lang === "ar" ? "en" : "ar");
  Z.key = ""; save(); render(); toast(t("toastLang"));
}

addEventListener("hashchange", () => { DRAWER = null; NOTIF = false; MODAL = null; EDIT = false; render(); scrollTo(0, 0); });

let blockClick = false;
document.addEventListener("click", (e) => {
  if (blockClick) { blockClick = false; e.preventDefault(); e.stopPropagation(); return; }
  const el = e.target.closest("[data-act]");
  if (NOTIF && !e.target.closest(".bell")) { NOTIF = false; if (!el) { render(); return; } }
  if (!el) return;
  if (el.dataset.act === "closemodal" && e.target.closest("[data-stop]") && !e.target.closest("button[data-act=closemodal]")) return;
  const a = el.dataset.act, arg = el.dataset.arg ?? "";
  const [c, x, y] = arg.split("|");
  switch (a) {
    case "enter": S.entered = true; save(); go("home"); break;
    case "exit": e.preventDefault(); S.entered = false; save(); location.hash = ""; render(); break;
    case "lang": lang(); break;
    case "notif": NOTIF = !NOTIF; render(); break;
    case "markall": S.read = D.notifications.map((n) => n.id); save(); render(); break;
    case "note": { S.read = [...new Set([...S.read, arg])]; save(); NOTIF = false; const n = D.notifications.find((q) => q.id === arg); if (n && spec().courses.includes(n.course)) go("course-" + lc(n.course)); else render(); break; }
    case "node": if (parse().v === "plan") { DRAWER = arg; render(); } else go("course-" + lc(arg)); break;
    case "closedrawer": DRAWER = null; render(); break;
    case "toggle": {
      const set = new Set(S.done[S.spec]);
      set.has(arg) ? set.delete(arg) : set.add(arg);
      S.done[S.spec] = [...set]; save(); render(); break;
    }
    case "filter": FILTER = arg; render(); break;
    case "pview": PLANVIEW = arg; render(); break;
    case "zoom": zoomBtn(arg); break;
    case "cf": CF = arg; render(); break;
    case "match": MATCH[c] = x; render(); break;
    case "matgo": MATCH[c] = x; break;
    case "file": MODAL = { kind: "file", id: arg, page: 1 }; render(); document.querySelector(".sheet button")?.focus(); break;
    case "fpage": MODAL.page += +arg; render(); break;
    case "closemodal": MODAL = null; render(); break;
    case "askfile": { const f = fileById(arg); MODAL = null; DRAFT[f.code] = (S.lang === "ar" ? "اشرح لي " : "Explain ") + fileTitle(f); CHAT[f.code] = null; go(`course-${lc(f.code)}-ai`); setTimeout(focusComposer, 50); break; }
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
    case "prcheck": P[arg].qs[P[arg].i].checked = true; render(); break;
    case "prnext": { const p = P[arg]; if (p.i < p.qs.length - 1) p.i++; else p.step = "done"; render(); break; }
    case "pragain": startPractice(arg); render(); break;
    case "prchange": P[arg].step = "setup"; render(); break;
    case "sq": SQ = arg; render(); document.getElementById("q")?.focus(); break;
    case "editon": EDIT = true; render(); document.getElementById("pf-name")?.focus(); break;
    case "editoff": EDIT = false; render(); break;
    case "reset": MODAL = { kind: "reset" }; render(); break;
    case "doreset": { const l = S.lang; S = { ...fresh(l), entered: true }; MODAL = null; DRAWER = null; for (const k in P) delete P[k]; save(); render(); toast(t("set.resetDone")); break; }
  }
});

document.addEventListener("submit", (e) => {
  const f = e.target.closest("[data-form]"); if (!f) return;
  e.preventDefault();
  if (f.dataset.form === "chat") send(f.dataset.arg, f.querySelector("textarea").value);
  if (f.dataset.form === "profile") {
    const fd = new FormData(f), name = String(fd.get("name") || "").trim();
    if (!name) return;
    S.name = name.slice(0, 40); S.year = +fd.get("year");
    if (fd.get("spec") !== S.spec) { S.spec = fd.get("spec"); DRAWER = null; Z.key = ""; CF = "all"; FILTER = "all"; }
    EDIT = false; save(); render(); toast(t("profile.saved"));
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "q") { SQ = e.target.value; const r = document.getElementById("results"); r.innerHTML = searchResults(); window.lucide?.createIcons?.(); }
  if (e.target.id === "composer") { const c = parse().code; if (c) DRAFT[c] = e.target.value; e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 140) + "px"; }
});
document.addEventListener("change", (e) => {
  const k = e.target.dataset.set; if (!k) return;
  if (k === "lang") lang(e.target.value);
  if (k === "ailang") { S.aiLang = e.target.value; save(); toast(t("set.saved")); }
  if (k === "notif") { S.notif[e.target.dataset.arg] = e.target.checked; save(); toast(t("set.saved")); }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { if (MODAL) MODAL = null; else if (DRAWER) DRAWER = null; else if (NOTIF) NOTIF = false; else return; render(); }
  if (e.key === "Enter" && !e.shiftKey && e.target.id === "composer") { e.preventDefault(); e.target.form.requestSubmit(); }
});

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
  if (d && d.done) S = { ...fresh(), ...d };
  window.claude?.hot?.snapshot?.(() => S);
  render();
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
