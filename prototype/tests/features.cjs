/* Feature tests for v6 and v7: page transitions, focus timer, swipe, what-if, notes → cards,
 * timetable, journey, rooms, word of the day, home layout, plus the v7 quality work
 * (in-place updates, data repair, crash page, plurals, counters, presentation mode,
 * share image, offline sheet, UNYDE icons and stars).
 * Usage: node tests/features.cjs   → prints "FEATURES OK" or the list of problems (exit 1). */
const { start, signedIn, go, BASE } = require("./lib.cjs");
const KEY = "unyde-demo-v2";

(async () => {
  const { browser, stop } = await start();
  const P = [], errs = [];
  const st = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const setSt = (p, fn) => p.evaluate(([k, f]) => { const s = JSON.parse(localStorage.getItem(k)); new Function("s", f)(s); localStorage.setItem(k, JSON.stringify(s)); }, [KEY, fn]);

  /* ───────── desktop, English ───────── */
  let p = await signedIn(browser, { errors: errs, lang: "en" });
  // transitions: page has a view-transition name, the root does not
  const vt = await p.evaluate(() => ({ root: getComputedStyle(document.documentElement).viewTransitionName, page: getComputedStyle(document.querySelector(".page")).viewTransitionName }));
  if (vt.root !== "none" || vt.page !== "page") P.push("view-transition names " + JSON.stringify(vt));
  // direction: list → detail is forward, back is back
  await go(p, "courses", 500); await go(p, "course-hm302", 500);
  const dir = await p.evaluate(() => new Promise((r) => { const seen = []; const mo = new MutationObserver(() => { const d = document.documentElement.dataset.nav; if (d) seen.push(d); }); mo.observe(document.documentElement, { attributes: true }); history.back(); setTimeout(() => { mo.disconnect(); r(seen.join(",")); }, 500); }));
  if (!dir.startsWith("back")) P.push("back navigation direction: " + dir);
  // focus timer survives page changes, pauses and stops
  await go(p, "home", 500); await p.locator("[data-act=pomostart]:visible").first().click(); await p.waitForTimeout(1300);
  if (!(await p.isVisible("#pomo .pomo-ring"))) P.push("focus timer missing");
  await go(p, "courses", 400); if (!(await p.isVisible("#pomo"))) P.push("focus timer lost on page change");
  await p.click("#pomo [data-arg=pause]"); await p.waitForTimeout(300); if ((await st(p)).pomo.paused == null) P.push("focus timer pause");
  await p.click("#pomo [data-arg=resume]"); await p.click("#pomo [data-arg=stop]"); await p.waitForTimeout(1200); if (await p.isVisible("#pomo")) P.push("focus timer stop");
  // what-if on the graduation path
  await go(p, "path", 500); await p.locator("label[for=wi-summer]").click(); await p.waitForTimeout(300);
  if (!(await p.locator(".wi-b.on").count())) P.push("what-if summer");
  // notes → review cards (only lines that look like term: definition)
  await go(p, "cards", 500); await p.click("[data-act=notes]"); await p.waitForTimeout(200);
  await p.fill("#n2c-text", "RevPAR - revenue per available room\nADR: average daily rate\nWhat is overbooking? selling more than you have\njunk line"); await p.waitForTimeout(200);
  if ((await p.locator(".n2c-it").count()) !== 3) P.push("notes → cards parsed " + (await p.locator(".n2c-it").count()));
  await p.click("form[data-form=n2c] [type=submit]"); await p.waitForTimeout(300);
  if ((await st(p)).myCards.length !== 3) P.push("notes → cards save");
  // timetable: add, show, reject end before start
  await go(p, "timetable", 500); await p.click("label[for=ttd-1]"); await p.fill("#tt-a", "15:00"); await p.fill("#tt-e", "16:00"); await p.click("form[data-form=tt] [type=submit]"); await p.waitForTimeout(300);
  if ((await st(p)).mySched.length !== 1) P.push("timetable save"); if (!(await p.locator(".ttc.mine").count())) P.push("timetable show");
  await p.fill("#tt-a", "15:00"); await p.fill("#tt-e", "14:00"); await p.click("label[for=ttd-2]"); await p.click("form[data-form=tt] [type=submit]"); await p.waitForTimeout(300);
  if (!(await p.isVisible("form[data-form=tt] .ferr"))) P.push("timetable error");
  // journey + letter to future self
  await go(p, "journey", 500); if ((await p.locator(".stn").count()) !== 16) P.push("journey stations");
  await p.fill("#lt-text", "Finish HM302 strong"); await p.click("form[data-form=letter] [type=submit]"); await p.waitForTimeout(300);
  if (!(await p.isVisible(".letter.sealed"))) P.push("letter sealed"); await p.click("[data-act=letter][data-arg=early]"); await p.waitForTimeout(200);
  if (!(await p.textContent(".lt-body")).includes("HM302")) P.push("letter open");
  // rooms: silent study
  await go(p, "rooms", 500); if (!(await p.isVisible(".grpch")) || !(await p.isVisible(".silent"))) P.push("rooms cards");
  await p.click("[data-act=silent]"); await p.waitForTimeout(1200); if (!(await st(p)).pomo?.silent) P.push("silent room");
  await p.click("#pomo [data-arg=stop]"); await p.waitForTimeout(300);
  // word of the day
  await go(p, "home", 500); const w = p.locator(".wordc .wopt:visible"); if ((await w.count()) !== 3) P.push("word options"); await w.first().click(); await p.waitForTimeout(300);
  if (!(await st(p)).word) P.push("word save");
  // home layout: size + drag order
  await p.locator("[data-act=homecfg]:visible").first().click(); await p.waitForTimeout(200);
  await p.click("[data-act=hsize][data-arg='today|l']"); await p.waitForTimeout(200);
  if ((await st(p)).home.size.today !== "l") P.push("home card size");
  await p.dragAndDrop(".hcfg[data-hk=word]", ".hcfg[data-hk=continue]"); await p.waitForTimeout(200);
  if ((await st(p)).home.order[0] !== "word") P.push("home drag order " + (await st(p)).home.order.join(","));
  await p.keyboard.press("Escape"); await p.waitForTimeout(200);
  // misc v6
  await go(p, "offline", 400); if (!(await p.locator(".masc").count())) P.push("mascot on empty state");
  await go(p, "prefs", 400); for (const id of ["st-tod", "st-spec", "st-swipe", "st-uicons", "st-stars"]) if (!(await p.locator("#" + id).count())) P.push("setting #" + id);
  await go(p, "course-hm302", 500); if (!(await p.locator(".shape3d .f").count())) P.push("course cube");

  /* v7: in-place updates keep typing and focus */
  await go(p, "home", 500);
  const kept = await p.evaluate(() => { document.querySelector(".post [data-act=opencm]")?.click(); const i = document.querySelector("[id^=cf-]"); if (!i) return "no comment box"; i.focus(); i.value = "typing…"; const id = i.id; document.querySelector(".post [data-act=helpful]").click(); const j = document.getElementById(id); return j === i && document.activeElement === i && i.value === "typing…" ? "ok" : "lost"; });
  if (kept !== "ok") P.push("same-page update lost focus/typing: " + kept);
  // v7: UNYDE icon set on/off
  const uic = await p.locator("svg.uic").count(); if (!uic) P.push("UNYDE icons not used");
  await go(p, "prefs", 400); await p.locator("#st-uicons").uncheck(); await p.waitForTimeout(200);
  if (await p.locator("svg.uic").count()) P.push("UNYDE icons toggle off"); await p.locator("#st-uicons").check(); await p.waitForTimeout(200);
  // v7: stars only in dark
  await p.click("label[for=theme-dark]"); await p.waitForTimeout(400); if (!(await p.locator("#stars").count())) P.push("stars missing in dark");
  await p.click("label[for=theme-light]"); await p.waitForTimeout(400); if (await p.locator("#stars").count()) P.push("stars shown in light");
  // v7: counters end on the real value
  await go(p, "more", 60); const early = await p.locator(".count b, .lbl b, .stat b").allInnerTexts();
  await p.waitForTimeout(1400); const late = await p.locator(".count b, .lbl b, .stat b").allInnerTexts();
  await p.locator("#app").evaluate(() => window.dispatchEvent(new Event("resize"))); await p.waitForTimeout(100);
  if (late.some((x) => /NaN|undefined/.test(x))) P.push("counter shows " + late.join(","));
  if (late.length && early.join() === late.join() && late.some((x) => /[1-9]/.test(x))) P.push("counters did not animate (" + late.join(",") + ")");
  // v7: presentation mode
  await go(p, "home", 400); await p.click(".top-present"); await p.waitForTimeout(400);
  if ((await p.evaluate(() => document.documentElement.dataset.present)) !== "1") P.push("presentation mode on");
  if (await p.isVisible(".side")) P.push("sidebar visible in presentation mode");
  await p.keyboard.press("Escape"); await p.waitForTimeout(300); if (await p.evaluate(() => document.documentElement.dataset.present)) P.push("presentation mode exit");
  // v7: offline sheet
  await p.context().setOffline(true); await p.evaluate(() => window.dispatchEvent(new Event("offline"))); await p.waitForTimeout(400);
  const offLink = p.locator("[data-act=offinfo]").first();
  if (!(await offLink.count())) P.push("offline bar link missing"); else { await offLink.click(); await p.waitForTimeout(300); if (!(await p.isVisible(".offl"))) P.push("offline sheet"); await p.keyboard.press("Escape"); }
  await p.context().setOffline(false); await p.evaluate(() => window.dispatchEvent(new Event("online"))); await p.waitForTimeout(300);
  // v7: English singulars
  for (const r of ["home", "courses", "cards", "events", "rooms", "path", "badges", "more"]) { await go(p, r, 350); const bad = (await p.locator("main").innerText()).match(/(^|[^\d.,])1 (days|hours|minutes|courses|weeks|cards|posts|members|questions|credits|students|items|comments|files)\b/); if (bad) P.push(`English plural on ${r}: "${bad[0].trim()}"`); }
  await p.context().close();

  /* ───────── phone, Arabic: timer finishes, badge share, swipe, plurals ───────── */
  p = await signedIn(browser, { width: 390, height: 844, touch: true, errors: errs });
  await setSt(p, "s.pomo = { mode: 'focus', len: 25, end: Date.now() + 1500 };"); await p.reload(); await p.waitForTimeout(3500);
  if (!(await p.isVisible("#pomo.done"))) P.push("focus timer did not finish");
  const s1 = await st(p); if (s1.cnt.pomo !== 1) P.push("focus count " + s1.cnt.pomo); if (!s1.badges.pomo1) P.push("focus badge");
  await p.click("#pomo [data-arg=break]"); await p.waitForTimeout(1200); if (!(await p.isVisible("#pomo.break"))) P.push("break mode");
  await p.click("#pomo [data-arg=min]"); await p.waitForTimeout(1200); if (!(await p.isVisible(".pomo-pill"))) P.push("timer minimise");
  await p.click("#pomo [data-arg=max]"); await p.click("#pomo [data-arg=stop]"); await p.waitForTimeout(300);
  // share an earned badge as an image
  await go(p, "badges", 500);
  const shareBtn = p.locator("[data-act=sharebadge]").first();
  if (!(await shareBtn.count())) P.push("share badge button missing");
  else { const dl = p.waitForEvent("download", { timeout: 5000 }).catch(() => null); await shareBtn.click(); const d = await dl; if (!d || !/\.png$/.test(d.suggestedFilename())) P.push("badge image download"); }
  // Arabic number agreement
  for (const r of ["home", "courses", "cards", "events", "rooms", "path", "more", "messages"]) { await go(p, r, 350); const bad = (await p.locator("main").innerText()).match(/(^|[^\d٠-٩])(1|2) (أيام|ساعات|دقائق|مواد|أسابيع|بطاقات|منشورات|أعضاء|أسئلة|ساعات معتمدة|طلاب|تعليقات|ملفات)(?=\s|$|[.,،])/); if (bad) P.push(`Arabic number agreement on ${r}: "${bad[0].trim()}"`); }
  // swipe between tabs (Arabic: swiping right goes forward)
  await go(p, "home", 700);
  const sw = async (x0, x1) => p.evaluate(([x0, x1]) => { const el = document.querySelector(".hello") || document.querySelector(".page"); const T = (x) => new Touch({ identifier: 2, target: el, clientX: x, clientY: 300 }); el.dispatchEvent(new TouchEvent("touchstart", { touches: [T(x0)], changedTouches: [T(x0)], bubbles: true })); el.dispatchEvent(new TouchEvent("touchend", { touches: [], changedTouches: [T(x1)], bubbles: true })); }, [x0, x1]);
  await sw(100, 300); await p.waitForTimeout(700); const h1 = await p.evaluate(() => location.hash); if (h1 !== "#courses") P.push("swipe forward → " + h1);
  await sw(300, 100); await p.waitForTimeout(700); const h2 = await p.evaluate(() => location.hash); if (h2 !== "#home") P.push("swipe back → " + h2);

  /* data repair: wrong types are reset, unreadable data is kept aside, never lost silently */
  await setSt(p, "s.home = 'oops'; s.badges = [1, 2];"); await p.reload(); await p.waitForTimeout(900);
  if (!(await p.isVisible(".shell"))) P.push("repair: app did not open"); const s2 = await st(p);
  if (!Array.isArray(s2.home?.order) || Array.isArray(s2.badges)) P.push("repair: bad fields not reset");
  await p.evaluate((k) => localStorage.setItem(k, "{not json"), KEY); await p.reload(); await p.waitForTimeout(900);
  if ((await p.evaluate((k) => localStorage.getItem(k + "-broken"), KEY)) !== "{not json") P.push("repair: unreadable data not kept aside");
  if (!(await p.isVisible("#a-id"))) P.push("repair: unreadable data should fall back to sign-in");
  await p.context().close();

  /* crash page: a view that throws shows a friendly page instead of a blank screen */
  p = await signedIn(browser, { lang: "en" });
  await go(p, "crash-test", 400);
  if (!(await p.isVisible(".crash"))) P.push("crash page not shown");
  else if ((await p.locator(".crash [data-act=crash]").count()) < 3) P.push("crash page actions");
  await p.click(".crash [data-act=crash][data-arg=home]"); await p.waitForTimeout(1200);
  if (!(await p.isVisible(".shell"))) P.push("crash page → home did not recover");
  await p.context().close();

  await stop();
  const realErrs = errs.filter((e) => !/net::ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  console.log((P.join("\n") || "FEATURES OK") + "\n" + (realErrs.join("\n") || "no page errors"));
  if (P.length || realErrs.length) process.exitCode = 1;
})();
