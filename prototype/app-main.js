/* UNYDE interactive prototype v7 — part 6 of 6: render, event handling, map pan and zoom, boot.
 * Plain scripts that share one global scope, loaded in order by index.html (core → views → design → flow → tools → main).
 * Reads demo data from window.UNYDE_DATA and text from window.UNYDE_I18N. All state stays in this browser (localStorage). */
/* ── render & interactions ─────────────────────────────────────────────── */
function applyTheme() {
  const root = document.documentElement;
  if (S.theme === "system") delete root.dataset.theme; else root.dataset.theme = isDark() ? "dark" : "light";
  root.dataset.oled = S.theme === "oled";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", S.theme === "oled" ? "#02060A" : isDark() ? "#0B1521" : "#E3F1F8");
}
function render() {
  try { if (location.hash === "#crash-test") throw new Error("crash test (opened #crash-test)"); renderInner(); } // #crash-test shows the error page on purpose
  catch (e) { console.error(e); try { app.innerHTML = crashView(e); } catch {} }
}
let CHANGED = false;
function renderInner() {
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
  CHANGED = LASTV !== location.hash;
  morph(app, !S.entered ? signin() : onb ? onboarding() : shell(r));
  LASTV = location.hash;
  if (CHANGED) countUp(app);
  stars();
  if (REPAIRED) { REPAIRED = false; setTimeout(() => toast(t("q7.repaired")), 300); }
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
  if (change6(el) || change7(el) || change5(el)) return;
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
const MAPBOUND = new WeakSet();
function setupMap() {
  const key = S.spec + S.lang;
  if (Z.key !== key) { Z.key = key; initView(); }
  applyZ();
  const vp = document.getElementById("vp");
  if (MAPBOUND.has(vp)) return; MAPBOUND.add(vp);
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
