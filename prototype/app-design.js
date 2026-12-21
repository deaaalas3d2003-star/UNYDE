/* UNYDE interactive prototype v7 — part 3 of 6: v4 design layer and v5 usability, aesthetics and value additions.
 * Plain scripts that share one global scope, loaded in order by index.html (core → views → design → flow → tools → main).
 * Reads demo data from window.UNYDE_DATA and text from window.UNYDE_I18N. All state stays in this browser (localStorage). */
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
function haptic(ms = 12) { if (S.haptics && navigator.userActivation?.hasBeenActive !== false) try { navigator.vibrate?.(ms); } catch {} }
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
function shareAch(a) {
  shareImage({ file: "unyde-achievement.png", kicker: t("comp.kinds." + a.kind), title: L(a.title), lines: [[L(a.org), a.year].filter(Boolean).join(" · "), S.name], foot: t("share.self") });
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
    <div class="badges">${BADGES.map(([id, icon]) => { const on = !!S.badges[id]; return `<div class="card bdg-c ${on ? "on" : ""}">${badgeArt(icon, on)}<b>${t("badge.n." + id)}</b><small>${on ? t("badge.on", { d: fmtDate(new Date(S.badges[id])) }) : t("badge.h." + id)}</small>${on ? `<span class="stars" aria-hidden="true">${ic("star")}</span><button class="btn sm ghost" data-act="sharebadge" data-arg="${id}">${ic("image-down")}${t("share.btn")}</button>` : ""}</div>`; }).join("")}</div>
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
  const font = (w, s) => `${w} ${s}px Montserrat, "Readex Pro", "IBM Plex Sans Arabic", sans-serif`;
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
  if (!on) return intro + `<div class="card empty" style="margin-top:16px">${mascot("chat")}<p>${t("mentor.off")}</p></div>`;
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
      : `<div class="card empty">${mascot("empty")}<p>${t("off.none")}</p><a class="btn" href="#courses">${ic("book-open")}${t("nav.courses")}</a></div>`}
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
