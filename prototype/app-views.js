/* UNYDE interactive prototype v7 — part 2 of 6: app shell and the main pages: home, communities, messages, profile, professor view, plan, courses, course page, search, settings.
 * Plain scripts that share one global scope, loaded in order by index.html (core → views → design → flow → tools → main).
 * Reads demo data from window.UNYDE_DATA and text from window.UNYDE_I18N. All state stays in this browser (localStorage). */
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
        <button class="cmd-btn" data-act="cmd" aria-keyshortcuts="Control+K">${ic("search")}<span>${t("cmd.open")}</span><kbd aria-hidden="true">Ctrl K</kbd></button>
        <button class="btn icon ghost top-search" data-act="cmd" aria-label="${esc(t("cmd.open"))}">${ic("search")}</button>
        ${S.role === "uni" ? "" : `<button class="btn icon ghost ${S.focus ? "on" : ""}" data-act="focus" aria-label="${esc(t("focus.toggle"))}" aria-pressed="${S.focus}">${ic("focus")}</button>`}
        ${presentBtn()}${themeBtn("ghost")}
        <button class="btn sm ghost top-lang" data-act="lang">${ic("languages")}<span lang="${S.lang === "ar" ? "en" : "ar"}">${t("switchLang")}</span><span class="sr"> · ${esc(t("switchLangLabel"))}</span></button>
        <div class="bell ${S.focus ? "muted-bell" : ""}"><button class="btn icon ghost" data-act="notif" aria-label="${esc(t("nav.notifications"))}" aria-expanded="${NOTIF}">${ic("bell")}</button>${unread && !inQuiet() ? '<span class="dot"></span>' : ""}${inQuiet() ? `<span class="quiet" title="${esc(t("quiet.on"))}">${ic("moon")}</span>` : ""}${NOTIF ? notifPop() : ""}</div>
        <a class="top-av" href="#profile">${av(myId())}<span class="sr">${t("nav.profile")}</span></a></header>
      ${navigator.onLine === false ? `<p class="offline" role="status">${ic("wifi-off")}${t("pwa.offline")}<button class="link" data-act="offinfo">${t("q7.offLink")}</button></p>` : ""}
      ${S.focus ? `<p class="focusbar" role="status">${ic("focus")}<span><b>${t("focus.on")}</b> · ${t("focus.onB")}</span><button class="btn sm" data-act="focus">${t("focus.off")}</button></p>` : ""}
      ${presentExit()}<main class="page ${LASTV !== location.hash && !VTING ? "enter" : ""}" id="main" data-w="${esc(location.hash)}">${view(r)}</main>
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
  if (focusBlocked(r.v)) return `<div class="card empty" style="margin-top:20px">${mascot("calm")}<h3>${t("focus.on")}</h3><p>${t("focus.blocked")}</p><div class="row-btns"><a class="btn primary" href="#home">${ic("house")}${t("nav.home")}</a><button class="btn" data-act="focus">${t("focus.off")}</button></div></div>`;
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
    ${cs.map((c, i) => `<a class="story" href="#course-${lc(c)}" data-lp="${c}" style="--d:${i * 40}ms;--ch:${courseHue(c)};--cc:${courseCol(c)}"><span class="sr">${esc(t("course.chatWith", { c: cname(c) }))}</span><span class="st-ring" aria-hidden="true"><span class="st-in"><b class="ltr">${c.replace(/\d+/, "")}</b><small class="ltr">${c.replace(/^[A-Z]+/, "")}</small></span><span class="st-ai">${ic("sparkles")}</span></span><span class="st-n">${esc(cname(c))}</span></a>`).join("")}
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
        ${un.length ? `<div class="feed">${un.map((p) => { OPEN.add(p.id); return postHTML(p); }).join("")}</div>` : `<div class="card empty">${mascot("done")}<p>${t("prof.allAnswered")}</p></div>`}</section>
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
    return `<button class="node s-${x} ${DRAWER === c ? "sel" : ""} ${dim ? "dim" : ""}" style="left:${p.x}px;top:${p.y}px" data-act="node" data-arg="${c}">
      <span class="cd">${ic(stIcon[x])}<span class="ltr">${c}</span><span>· ${t("credits", { n: C[c].cr })}</span>${isElective(c) ? `<span>· ${t("req.elective")}</span>` : ""}</span><span class="nm">${esc(cname(c))}</span><span class="sr">, ${t("status." + x)}</span></button>`;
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
  return `<div class="ccard s-${x} has-chat" style="--ch:${courseHue(c)};--cc:${courseCol(c)}" data-lp="${c}"><a class="ccard-l" href="#course-${lc(c)}-about">${inner}</a><a class="chat-cta" href="#course-${lc(c)}">${ic("sparkles")}<span>${t("course.ai")}</span><span class="sr"> · ${esc(cname(c))}</span></a></div>`;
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
