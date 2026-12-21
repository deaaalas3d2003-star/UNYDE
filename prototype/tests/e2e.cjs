/* End-to-end regression for the whole prototype: sign-in, every route in Arabic and English on
 * desktop and phone (overflow, untranslated keys, unrendered icons), then the main flows.
 * Usage: node tests/e2e.cjs            (OUT=/some/dir also saves screenshots there)
 * Exits 1 and lists the problems if anything fails. */
const fs = require("fs"), os = require("os"), path = require("path");
const { start, BASE } = require("./lib.cjs");
const out = process.env.OUT || "";
const shot = (p, name, o = {}) => (out ? p.screenshot({ path: path.join(out, name), ...o }) : null);
// a small valid PNG for the photo-post test (generated, so the suite needs no fixture files)
const PHOTO = path.join(os.tmpdir(), "unyde-test-photo.png");
fs.writeFileSync(PHOTO, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAG0lEQVR4nGNQS3hHEmIY1TCqYVTDqIZhqgEAqwbEJYR1UeMAAAAASUVORK5CYII=", "base64"));
(async () => {
  const { browser: b, stop } = await start();
  const problems = [];
  const routes = ["home", "community", "c-hm302", "c-hospx", "messages", "m-d-p1", "m-r-s5", "courses", "course-hm302", "course-hm302-community", "course-hm302-materials", "course-hm202-practice", "course-hm302-about", "plan", "search", "profile", "u-p1", "u-s1", "privacy", "prefs", "more", "path", "cards", "rooms", "r-rm1", "partners", "market", "events", "projects", "cv", "course-hm302-exam"];
  for (const [vp, w, h] of [["desk", 1440, 900], ["phone", 390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, ignoreHTTPSErrors: true, hasTouch: vp === "phone" });
    const p = await ctx.newPage();
    p.on("console", (m) => m.type() === "error" && problems.push(`${vp} console: ${m.text()}`));
    p.on("pageerror", (e) => problems.push(`${vp} pageerror: ${e}`));
    await p.goto(BASE);
    await p.waitForTimeout(1500);
    await shot(p, `${vp}-signin.png`);
    // validation error
    await p.click(".auth-form button[type=submit]"); await p.waitForTimeout(200);
    if (!(await p.isVisible(".ferr"))) problems.push(`${vp} signin error state missing`);
    await p.fill("#a-id", "2026001"); await p.click(".auth-form button[type=submit]"); await p.waitForTimeout(150);
    if (!(await p.locator(".ferr").innerText()).includes("كلمة")) problems.push(`${vp} pw error missing`);
    await p.fill("#a-pw", "x"); await p.click(".auth-form button[type=submit]"); await p.waitForTimeout(1100);
    if (!(await p.isVisible(".onb-card"))) problems.push(`${vp} onboarding missing`);
    await shot(p, `${vp}-onb1.png`);
    if (vp === "desk") {
      await p.click("[data-act=onbspec][data-arg=hm]"); await p.click("[data-act=onbgo][data-arg='1']"); await p.waitForTimeout(150);
      await shot(p, `${vp}-onb2.png`);
      await p.click("[data-act=onbgo][data-arg='1']"); await p.waitForTimeout(150);
      await shot(p, `${vp}-onb3.png`);
    }
    await p.click("[data-act=onbskip]"); await p.waitForTimeout(80);
    if (!(await p.locator(".post.skel").count())) problems.push(`${vp} skeleton missing`);
    await p.waitForTimeout(700);
    if (!(await p.isVisible(".shell"))) problems.push(`${vp} sign-in did not enter`);
    if (await p.locator(".post.skel").count()) problems.push(`${vp} skeleton stuck`);
    for (const lang of ["ar", "en"]) {
      for (const r of routes) {
        await p.evaluate((r) => (location.hash = r), r);
        await p.waitForTimeout(350);
        const info = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, left: [...document.querySelectorAll("i[data-lucide]")].map(i => i.dataset.lucide), raw: (document.body.innerText.match(/\b[a-z]+\.[a-zA-Z.]+\b/g) || []).filter(x => /^(feed|post|comp|comm|msg|me|prof|priv|day|auth|nav|course|set|role|theme|search|report|ago|path|exam|cards|rooms|partners|market|events|projects|onb|cmd|look|gest|pwa|faq|poll|uni|trust|focus|mod|cv|more|navg|home|ai)\./.test(x)) }));
        if (info.over > 1) problems.push(`${vp} ${lang} ${r}: overflow ${info.over}px`);
        if (info.left.length) problems.push(`${vp} ${lang} ${r}: icons not rendered ${[...new Set(info.left)]}`);
        if (info.raw.length) problems.push(`${vp} ${lang} ${r}: missing strings ${[...new Set(info.raw)]}`);
        if (lang === "ar") await shot(p, `${vp}-${r}.png`);
      }
      if (lang === "ar") { await p.evaluate(() => (location.hash = "prefs")); await p.waitForTimeout(200); await p.click("#lang-en"); await p.waitForTimeout(300); }
    }
    // interactions in English
    await p.evaluate(() => (location.hash = "home")); await p.waitForTimeout(300);
    const first = p.locator(".post").first();
    await first.locator("[data-act=helpful]").click(); await p.waitForTimeout(150);
    if ((await p.locator(".post").first().locator("[data-act=helpful]").getAttribute("aria-pressed")) !== "true") problems.push(`${vp} helpful toggle failed`);
    await p.locator(".post").first().locator("[data-act=opencm]").first().click(); await p.waitForTimeout(150);
    const pid = await p.locator(".post").first().getAttribute("id");
    await p.fill(`#cf-${pid.slice(5)}`, "Thanks, very clear!"); await p.press(`#cf-${pid.slice(5)}`, "Enter"); await p.waitForTimeout(200);
    if (!(await p.locator(`#${pid}`).innerText()).includes("Thanks, very clear!")) problems.push(`${vp} comment failed`);
    // compose a question with validation
    await p.click(vp === "phone" ? ".bn-create" : ".side-create"); await p.waitForTimeout(200);
    await p.click('[data-act=ctype][data-arg=question]'); await p.waitForTimeout(100);
    await p.click(".sheet [type=submit]"); await p.waitForTimeout(100);
    if (!(await p.isVisible(".sheet .ferr"))) problems.push(`${vp} compose validation missing`);
    await p.fill("#cp-text", "Which chapters are in the midterm?");
    await p.selectOption("#cp-course", "HM302"); await p.waitForTimeout(100);
    await shot(p, `${vp}-compose.png`);
    await p.click(".sheet [type=submit]"); await p.waitForTimeout(300);
    if (!(await p.locator(".post").first().innerText()).includes("midterm")) problems.push(`${vp} publish failed`);
    // ask tutor from question -> course chat prefilled
    await p.locator(".post").first().locator("[data-act=askpost]").click(); await p.waitForTimeout(300);
    if (!(await p.inputValue("#composer")).includes("midterm")) problems.push(`${vp} askpost draft missing`);
    await p.click(".composer button[type=submit]"); await p.waitForTimeout(1500);
    if (!(await p.locator(".msg.bot .bub").last().innerText()).includes("simulated")) problems.push(`${vp} tutor reply missing`);
    await shot(p, `${vp}-en-tutor.png`);
    // photo post
    await p.evaluate(() => (location.hash = "home")); await p.waitForTimeout(200);
    await p.click('.cbar [data-act=compose][data-arg^=photo]'); await p.waitForTimeout(200);
    await p.setInputFiles("#cp-file", PHOTO); await p.waitForTimeout(700);
    if (!(await p.isVisible(".photo-in img"))) problems.push(`${vp} photo preview missing`);
    await p.click(".sheet [type=submit]"); await p.waitForTimeout(300);
    if (!(await p.isVisible(".post .pimg"))) problems.push(`${vp} photo post missing`);
    // messages: send + request accept
    await p.evaluate(() => (location.hash = "m-d-s1")); await p.waitForTimeout(300);
    await p.fill("#dm-in", "Sure, Thursday works"); await p.press("#dm-in", "Enter"); await p.waitForTimeout(200);
    if (!(await p.locator(".th-b").innerText()).includes("Thursday works")) problems.push(`${vp} dm failed`);
    await shot(p, `${vp}-en-dm.png`);
    await p.evaluate(() => (location.hash = "m-r-s5")); await p.waitForTimeout(300);
    await p.click("[data-act=reqok]"); await p.waitForTimeout(200);
    if (!(await p.isVisible("#dm-in"))) problems.push(`${vp} request accept failed`);
    // blocked messaging
    await p.evaluate(() => (location.hash = "u-p2")); await p.waitForTimeout(300);
    if (!(await p.isVisible(".blocked"))) problems.push(`${vp} p2 should block DMs`);
    // cross-uni join confirmation
    await p.evaluate(() => (location.hash = "c-hospx")); await p.waitForTimeout(300);
    await p.click(".chero [data-act=join]"); await p.waitForTimeout(200);
    if (!(await p.isVisible(".dialog"))) problems.push(`${vp} cross confirm missing`);
    await p.click("[data-act=crossok]"); await p.waitForTimeout(200);
    if ((await p.getAttribute(".chero [data-act=join]", "aria-pressed")) !== "true") problems.push(`${vp} cross join failed`);
    // report flow
    await p.evaluate(() => (location.hash = "c-hospx")); await p.waitForTimeout(200);
    await p.click(".post [data-act=menu]"); await p.click(".menu [data-act=report]"); await p.waitForTimeout(150);
    await p.click("[data-act=doreport]"); await p.waitForTimeout(200);
    if (await p.locator("#post-x1").count()) problems.push(`${vp} report did not hide`);
    // profile view-as + achievement
    await p.evaluate(() => (location.hash = "profile")); await p.waitForTimeout(300);
    await p.click(".card-h [data-act=compose]"); await p.waitForTimeout(150);
    await p.fill("#cp-title", "Excel for business certificate"); await p.click(".sheet [type=submit]"); await p.waitForTimeout(300);
    await p.evaluate(() => (location.hash = "profile")); await p.waitForTimeout(300);
    if (!(await p.locator(".prof-col").first().innerText()).includes("Excel for business")) problems.push(`${vp} achievement not on profile`);
    await p.click("[data-act=viewas]"); await p.waitForTimeout(200);
    if (!(await p.locator("main").innerText()).includes("Hidden by privacy")) {} // progress hidden by default -> card absent
    if (await p.locator(".prof-col .prog").count()) problems.push(`${vp} progress visible in view-as despite privacy`);
    await shot(p, `${vp}-en-viewas.png`, { fullPage: false });
    // professor view
    await p.evaluate(() => (location.hash = "prefs")); await p.waitForTimeout(200);
    await p.click("#role-prof"); await p.waitForTimeout(400);
    if (!(await p.locator("main").innerText()).includes("Professor view")) problems.push(`${vp} prof view missing`);
    const unans = await p.locator(".feed .post").count();
    if (!unans) problems.push(`${vp} no unanswered questions`);
    const fid = (await p.locator(".feed .post").first().getAttribute("id")).slice(5);
    await p.fill(`#cf-${fid}`, "Good question. See chapter 3."); await p.press(`#cf-${fid}`, "Enter"); await p.waitForTimeout(300);
    if ((await p.locator(".feed .post").count()) !== unans - 1) problems.push(`${vp} answering did not clear question`);
    await shot(p, `${vp}-en-prof.png`);
    await p.evaluate(() => (location.hash = "prefs")); await p.waitForTimeout(200); await p.click("#role-student");
    await p.waitForTimeout(300);

    // ===== v3 features (English) =====
    const go = async (h, ms = 300) => { await p.evaluate((h) => (location.hash = h), h); await p.waitForTimeout(ms); };
    const txt = async (sel = "main") => p.locator(sel).first().innerText();
    // command palette
    if (vp === "desk") {
      await go("home"); await p.keyboard.press("Control+k"); await p.waitForTimeout(200);
      if (!(await p.isVisible("#cmd-q"))) problems.push("cmd palette missing");
      await p.keyboard.type("HM302"); await p.waitForTimeout(100);
      await shot(p, `${vp}-en-cmd.png`);
      await p.keyboard.press("Enter"); await p.waitForTimeout(300);
      if (!(await p.evaluate(() => location.hash)).startsWith("#course-hm302")) problems.push("cmd enter did not navigate: " + (await p.evaluate(() => location.hash)));
      await go("home"); await p.keyboard.press("Control+k"); await p.waitForTimeout(150); await p.keyboard.type("ask RevPAR"); await p.waitForTimeout(100);
      await p.keyboard.press("Enter"); await p.waitForTimeout(400);
      if (!(await p.inputValue("#composer").catch(() => "")).includes("RevPAR")) problems.push("cmd ask did not prefill tutor");
    } else { await go("home"); await p.click(".top-search"); await p.waitForTimeout(200); if (!(await p.isVisible("#cmd-q"))) problems.push(`${vp} cmd palette (button) missing`); await p.keyboard.press("Escape"); await p.waitForTimeout(100); }
    // tutor: not found + repeat
    await go("course-hm302"); await p.click("[data-act=newchat]"); await p.waitForTimeout(100);
    await p.fill("#composer", "What is the weather on Mars"); await p.press("#composer", "Enter"); await p.waitForTimeout(1400);
    if (!(await p.isVisible(".msg.bot [data-act=askcomm]"))) problems.push(`${vp} not-found reply missing`);
    for (let i = 0; i < 3; i++) { await p.fill("#composer", "Explain forecasting demand again"); await p.press("#composer", "Enter"); await p.waitForTimeout(1300); }
    if (!(await p.isVisible(".repeat"))) problems.push(`${vp} repeat suggestion missing`);
    if (!(await txt(".msg.bot .srcs >> nth=-1")).includes("slide")) problems.push(`${vp} slide reference missing`);
    await shot(p, `${vp}-en-tutor3.png`);
    await p.click(".msg.bot [data-act=askcomm]"); await p.waitForTimeout(300);
    if (!(await p.inputValue("#cp-text")).includes("Mars")) problems.push(`${vp} ask community not prefilled`);
    await p.keyboard.press("Escape"); await p.waitForTimeout(100);
    // path planner
    await go("path");
    const sems15 = await txt(".grad > b");
    await p.click("[data-act=pathmax][data-arg='12']"); await p.waitForTimeout(150);
    const sems12 = await txt(".grad > b");
    if (sems12 === sems15) problems.push(`${vp} path max credits had no effect (${sems12})`);
    const opt = await p.locator("#path-skip option").nth(1).getAttribute("value");
    await p.selectOption("#path-skip", opt); await p.waitForTimeout(150);
    if (!(await p.isVisible(".grad .callout"))) problems.push(`${vp} skip what-if missing`);
    await p.click("[data-act=pathadopt]"); await p.waitForTimeout(150);
    await shot(p, `${vp}-en-path.png`);
    // exam night
    await go("course-hm302-exam");
    await p.locator("[data-exam]").first().check(); await p.waitForTimeout(150);
    if (!(await txt()).includes("1 of")) problems.push(`${vp} exam checklist failed`);
    await shot(p, `${vp}-en-exam.png`);
    // practice wrong answer → card
    await go("course-hm202-practice"); await p.click("[data-act=prstart]"); await p.waitForTimeout(150);
    for (let i = 0; i < 5; i++) {
      const btns = p.locator(".ans button"); const n = await btns.count();
      let picked = false;
      for (let k = 0; k < n && !picked; k++) { await btns.nth(k).click(); await p.click("[data-act=prcheck]"); await p.waitForTimeout(80); picked = true; }
      await p.click("[data-act=prnext]"); await p.waitForTimeout(80);
    }
    // cards
    await go("cards");
    const before = await txt(".flash-wrap .muted");
    await p.click(".flash"); await p.waitForTimeout(600);
    await shot(p, `${vp}-en-cards.png`);
    await p.click("[data-act=rate][data-arg$='|good']"); await p.waitForTimeout(200);
    const after = await txt(".flash-wrap .muted").catch(() => "");
    if (before === after) problems.push(`${vp} rating a card did not advance`);
    // rooms
    await go("rooms"); await p.click("[data-act=newroom]"); await p.waitForTimeout(150);
    await p.fill("#rm-topic", "Chapter 3 together"); await p.click(".sheet [type=submit]"); await p.waitForTimeout(300);
    if (!(await p.evaluate(() => location.hash)).startsWith("#r-ur")) problems.push(`${vp} room create failed`);
    await p.click("[data-act=tgo]"); await p.waitForTimeout(1300);
    if ((await txt("#timer")) === "25:00") problems.push(`${vp} timer not running`);
    await p.click("[data-act=tgo]"); await p.waitForTimeout(100);
    await p.fill("#rm-in", "Starting chapter 3 now"); await p.press("#rm-in", "Enter"); await p.waitForTimeout(150);
    if (!(await txt(".room-chat")).includes("chapter 3 now")) problems.push(`${vp} room chat failed`);
    await shot(p, `${vp}-en-room.png`);
    // partners
    await go("partners"); await p.click("[data-act=pton]"); await p.waitForTimeout(150);
    if (await p.locator("#pt-course option[value=HM302]").count()) await p.selectOption("#pt-course", "HM302"); await p.waitForTimeout(150);
    await p.click("[data-act=ptslot][data-arg='0e']"); await p.waitForTimeout(150);
    if (!(await p.locator(".match").count())) problems.push(`${vp} no partner match`);
    await shot(p, `${vp}-en-partners.png`);
    // market
    await go("market"); await p.click("[data-act=sell]"); await p.waitForTimeout(150);
    await p.fill("#sl-title", "My HM302 notes"); await p.selectOption("#sl-kind", "notes"); await p.click(".sheet [type=submit]"); await p.waitForTimeout(150);
    if (!(await p.isVisible(".sheet .ferr"))) problems.push(`${vp} own-notes confirmation not enforced`);
    await p.check("input[name=own]"); await p.click(".sheet [type=submit]"); await p.waitForTimeout(200);
    if (!(await txt()).includes("My HM302 notes")) problems.push(`${vp} listing not added`);
    await shot(p, `${vp}-en-market.png`);
    await p.click("[data-act=contact][data-arg=l1]"); await p.waitForTimeout(300);
    if (!(await p.inputValue("#dm-in")).includes("still available")) problems.push(`${vp} contact seller not prefilled`);
    // events
    await go("events"); await p.click("[data-act=going][data-arg=e1]"); await p.click("[data-act=remind][data-arg=e2]"); await p.waitForTimeout(150);
    const dl = p.waitForEvent("download"); await p.click("[data-act=ics][data-arg=e1]"); const d = await dl;
    if (!d.suggestedFilename().endsWith(".ics")) problems.push(`${vp} ics download failed`);
    await p.click("[data-act=notif]"); await p.waitForTimeout(150);
    if (!(await txt(".pop")).includes("Reminder")) problems.push(`${vp} reminder notification missing`);
    await p.click("[data-act=notif]"); await p.waitForTimeout(100);
    await shot(p, `${vp}-en-events.png`);
    // projects
    await go("projects"); await p.fill("#tk-text", "Write the conclusion"); await p.click(".task-form [type=submit]"); await p.waitForTimeout(150);
    const todo = p.locator(".kcol").first();
    if (!(await todo.innerText()).includes("Write the conclusion")) problems.push(`${vp} task add failed`);
    await todo.locator(".kcard").last().locator("[data-act=tmove]").click(); await p.waitForTimeout(150);
    if (!(await p.locator(".kcol").nth(1).innerText()).includes("Write the conclusion")) problems.push(`${vp} task move failed`);
    await shot(p, `${vp}-en-projects.png`);
    // poll vote
    await go("home"); await p.click("[data-act=feedf][data-arg=poll]"); await p.waitForTimeout(150);
    await p.locator("[data-act=vote]").nth(1).click(); await p.waitForTimeout(150);
    if (!(await p.locator(".pollr.me").count())) problems.push(`${vp} poll vote failed`);
    await p.click("[data-act=feedf][data-arg=all]");
    // moderation
    await p.click(vp === "phone" ? ".bn-create" : ".side-create"); await p.waitForTimeout(150);
    await p.fill("#cp-text", "Call me on 0791234567 for the notes"); await p.click(".sheet [type=submit]"); await p.waitForTimeout(150);
    if (!(await p.isVisible("[data-act=modany]"))) problems.push(`${vp} phone warning missing`);
    await shot(p, `${vp}-en-mod.png`);
    await p.click("[data-act=modedit]"); await p.waitForTimeout(150);
    await p.fill("#cp-text", "Selling the leaked exam answers"); await p.click(".sheet [type=submit]"); await p.waitForTimeout(150);
    if (await p.isVisible("[data-act=modany]")) problems.push(`${vp} leak should not allow post anyway`);
    await p.click("[data-act=modedit]"); await p.keyboard.press("Escape"); await p.waitForTimeout(100);
    // swipe to save + long press (phone)
    if (vp === "phone") {
      await go("home");
      const id = await p.locator(".post").first().getAttribute("id");
      await p.evaluate((id) => { const el = document.getElementById(id), r = el.getBoundingClientRect(), y = r.top + 60;
        const T = (x) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
        el.dispatchEvent(new TouchEvent("touchstart", { touches: [T(300)], changedTouches: [T(300)], bubbles: true }));
        el.dispatchEvent(new TouchEvent("touchmove", { touches: [T(220)], changedTouches: [T(220)], bubbles: true }));
        el.dispatchEvent(new TouchEvent("touchend", { touches: [], changedTouches: [T(150)], bubbles: true })); }, id);
      await p.waitForTimeout(200);
      if ((await p.locator(`#${id} [data-act=save][aria-pressed]`).getAttribute("aria-pressed")) !== "true") problems.push("swipe to save failed");
      await p.evaluate(() => { const el = document.querySelector(".story[data-lp]"), r = el.getBoundingClientRect();
        const T = new Touch({ identifier: 2, target: el, clientX: r.left + 20, clientY: r.top + 20 });
        el.dispatchEvent(new TouchEvent("touchstart", { touches: [T], changedTouches: [T], bubbles: true })); });
      await p.waitForTimeout(700);
      if (!(await p.isVisible(".quick"))) problems.push("long-press quick actions missing");
      await shot(p, `${vp}-en-quick.png`);
      await p.evaluate(() => { const el = document.querySelector(".story[data-lp]"); const T = new Touch({ identifier: 2, target: el, clientX: 0, clientY: 0 }); el.dispatchEvent(new TouchEvent("touchend", { touches: [], changedTouches: [T], bubbles: true })); });
      await p.keyboard.press("Escape"); await p.waitForTimeout(100);
    }
    // focus mode
    await go("home"); await p.click(".top [data-act=focus]"); await p.waitForTimeout(200);
    if (await p.locator(".feed .post").count()) problems.push(`${vp} focus mode still shows feed`);
    await shot(p, `${vp}-en-focus.png`);
    await go("community"); if (!(await txt()).includes("hidden while focus")) problems.push(`${vp} focus did not block community`);
    await p.click("main [data-act=focus]"); await p.waitForTimeout(150);
    // appearance
    await go("prefs"); await p.click("label[for=ac-steel]"); await p.waitForTimeout(200);
    if ((await p.evaluate(() => document.documentElement.dataset.accent)) !== "steel") problems.push(`${vp} accent failed`);
    // v4 checks
    await go("prefs"); await p.click("label[for=ac-blue]"); await p.waitForTimeout(150);
    await go("home");
    if (!(await p.isVisible(".hello.sky"))) problems.push(`${vp} sky band missing`);
    if (!(await p.locator(".card.week:visible").count())) problems.push(`${vp} week card missing`);
    await p.click(".hello.sky [data-act=homecfg]"); await p.waitForTimeout(200);
    await p.locator("[data-hshow=week]").uncheck(); await p.waitForTimeout(200);
    await p.keyboard.press("Escape"); await p.waitForTimeout(150);
    if ((await p.evaluate(() => JSON.parse(localStorage.getItem("unyde-demo-v2")).home.hide)).indexOf("week") < 0) problems.push(`${vp} homecfg hide failed`);
    await p.click(".hello.sky [data-act=homecfg]"); await p.waitForTimeout(200);
    await p.click("[data-act=hmove][data-arg='tools|-1']").catch(() => problems.push(`${vp} hmove missing`)); await p.waitForTimeout(150);
    if ((await p.evaluate(() => JSON.parse(localStorage.getItem("unyde-demo-v2")).home.order[2])) !== "tools") problems.push(`${vp} reorder failed`);
    await p.click("[data-act=hreset]"); await p.waitForTimeout(150); await p.keyboard.press("Escape"); await p.waitForTimeout(150);
    // DM reaction
    await go("m-d-s1"); await p.locator(".rx-add").first().click(); await p.waitForTimeout(150);
    await p.locator(".rx-pick button").first().click(); await p.waitForTimeout(150);
    if (!(await p.locator(".rx").count())) problems.push(`${vp} reaction failed`);
    // celebration
    await go("prefs"); await p.click("[data-act=fxtest]"); await p.waitForTimeout(100);
    if (!(await p.locator(".confetti").count())) problems.push(`${vp} confetti missing`);
    // season + digits + contrast + oled
    await p.click("label[for=season-exam]"); await p.waitForTimeout(150);
    if ((await p.evaluate(() => document.documentElement.dataset.season)) !== "exam") problems.push(`${vp} season failed`);
    await p.click("#st-contrast"); await p.waitForTimeout(150);
    if ((await p.evaluate(() => document.documentElement.dataset.contrast)) !== "true") problems.push(`${vp} contrast failed`);
    await p.click("#st-contrast"); await p.click("label[for=season-none]"); await p.waitForTimeout(150);
    await p.click("label[for=theme-oled]"); await p.waitForTimeout(150);
    if ((await p.evaluate(() => document.documentElement.dataset.oled)) !== "true") problems.push(`${vp} oled failed`);
    await shot(p, `${vp}-en-oled.png`);
    await p.click("label[for=theme-light]"); await p.waitForTimeout(150);
    await p.click("label[for=lang-ar]"); await p.click("label[for=digits-arab]"); await p.waitForTimeout(200);
    await go("plan"); if (!/[٠-٩]/.test(await txt())) problems.push(`${vp} arabic digits failed`);
    await go("prefs"); await p.click("label[for=digits-latn]"); await p.click("label[for=lang-en]"); await p.waitForTimeout(200);
    // share image
    await go("profile");
    const sh = p.locator("[data-act=shareach]").first();
    if (await sh.count()) { const [dl] = await Promise.all([p.waitForEvent("download", { timeout: 5000 }).catch(() => null), sh.click()]); if (!dl || !dl.suggestedFilename().endsWith(".png")) problems.push(`${vp} share png failed`); }
    else problems.push(`${vp} share link missing`);
    await shot(p, `${vp}-en-prefs.png`, { fullPage: true });
    await go("home"); await shot(p, `${vp}-en-steel.png`);
    await go("prefs"); await p.click("label[for=ac-blue]"); await p.waitForTimeout(150);

    // ── v5 checks ──
    const st = () => p.evaluate(() => JSON.parse(localStorage.getItem("unyde-demo-v2")));
    await go("course-hm302-practice"); await go("home");
    if (!(await p.locator(".cont[href='#course-hm302-practice']").count())) problems.push(`${vp} continue card missing`);
    const tch = p.locator("[data-today]"); const tn = await tch.count();
    if (tn !== 3) problems.push(`${vp} today plan has ${tn} tasks`);
    for (let i = 0; i < tn; i++) { await p.locator("[data-today]").nth(i).check(); await p.waitForTimeout(120); }
    if ((await st()).todayPlan.done.length !== tn) problems.push(`${vp} today plan ticks not saved`);
    if (!(await p.locator(".exam-soon").count())) problems.push(`${vp} exam-soon banner missing`);
    await p.click("[data-act=exdismiss]"); await p.waitForTimeout(150);
    if (await p.locator(".exam-soon").count()) problems.push(`${vp} exam-soon not dismissed`);
    await p.locator("[data-act=goal][data-arg='3']:visible").first().click(); await p.waitForTimeout(150);
    if ((await st()).goal !== 3) problems.push(`${vp} goal not saved`);
    // smart search
    await go("search");
    for (const [q, want] of [["taswee2", "Hospitality Marketing"], ["hm 302", "Hotel Revenue"], ["marketng", "Marketing"]]) { await p.fill("#q", q); await p.waitForTimeout(150); if (!(await txt("#results")).includes(want)) problems.push(`${vp} smart search "${q}" failed`); }
    // undo after rating a card
    await go("cards"); const cBefore = Object.keys((await st()).cards).length;
    await p.click("[data-act=flip]").catch(() => {}); await p.waitForTimeout(100);
    await p.locator("[data-act=rate]").first().click(); await p.waitForTimeout(120);
    if (!(await p.isVisible(".toast-undo"))) problems.push(`${vp} undo toast missing`);
    else { await p.click(".toast-undo"); await p.waitForTimeout(150); if (Object.keys((await st()).cards).length !== cBefore) problems.push(`${vp} undo did not restore`); }
    // similar questions while writing
    await go("home"); await p.locator(".side-create:visible, .bn-create:visible").first().click(); await p.waitForTimeout(150);
    await p.locator("[data-act=ctype][data-arg=question]").click(); await p.waitForTimeout(100);
    await p.fill("#cp-text", "How do I calculate RevPAR when rooms are closed?"); await p.waitForTimeout(150);
    if (!(await p.locator("#dups .dup").count())) problems.push(`${vp} similar questions not shown`);
    await p.keyboard.press("Escape"); await p.waitForTimeout(100);
    // mentors
    await go("mentors"); await p.locator("#mt-want").check(); await p.waitForTimeout(150);
    if (!(await p.locator(".mentor").count())) problems.push(`${vp} mentors missing`);
    await p.locator("[data-act=mreq]").first().click(); await p.waitForTimeout(150);
    if (!(await p.locator("[data-act=mreq][disabled]").count())) problems.push(`${vp} mentor request not saved`);
    // tips: a professor comment is refused, a course tip is kept for review
    await go("course-hm202-about"); await p.fill("#tip-in", "Dr. Layla grades hard"); await p.click(".tip-f [type=submit]"); await p.waitForTimeout(150);
    if (!(await p.isVisible(".tips .ferr"))) problems.push(`${vp} professor tip not refused`);
    await p.fill("#tip-in", "Learn the check-in steps in order"); await p.click(".tip-f [type=submit]"); await p.waitForTimeout(150);
    if (!(await txt(".tips")).includes("Waiting for review")) problems.push(`${vp} tip not pending`);
    // skills, trust, offline, badges
    await go("skills"); if ((await p.locator(".career").count()) < 3) problems.push(`${vp} careers missing`);
    await go("cv"); if (!(await txt(".cv-paper")).match(/Skills from completed courses|مهارات من المواد المكتملة/i)) problems.push(`${vp} CV skills missing: ` + (await txt(".cv-paper")).slice(0,700).replace(/\n/g," | ") + JSON.stringify(await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem("unyde-demo-v2"));return {spec:s.spec,plan:s.plan}})).slice(0,600));
    await go("trust"); if ((await p.locator(".who-t tr").count()) !== 4) problems.push(`${vp} trust table wrong`);
    await go("course-hm302-materials"); await p.click("[data-act=offline]"); await p.waitForTimeout(150);
    await go("offline"); if ((await p.locator(".off-c").count()) !== 1) problems.push(`${vp} offline save failed`);
    await go("badges"); if (!(await p.locator(".bdg-c.on").count())) problems.push(`${vp} no badges earned`);
    await shot(p, `${vp}-en-badges.png`);
    // recap story and image
    await go("recap"); for (let i = 0; i < 4; i++) { await p.click("[data-act=recap][data-arg='1']"); await p.waitForTimeout(120); }
    { const [dl] = await Promise.all([p.waitForEvent("download", { timeout: 5000 }).catch(() => null), p.click("[data-act=recapimg]")]); if (!dl || !dl.suggestedFilename().endsWith(".png")) problems.push(`${vp} recap image failed`); }
    // own question: "this helped me"
    await p.evaluate(() => { const s = JSON.parse(localStorage.getItem("unyde-demo-v2")); s.posts.unshift({ id: "tq1", type: "question", by: "me", ts: Date.now(), comm: "hm302", course: "HM302", text: "Test question about forecasting", helpful: 0, comments: [{ id: "tc1", by: "s1", ts: Date.now(), text: "Use last year's data." }] }); localStorage.setItem("unyde-demo-v2", JSON.stringify(s)); });
    await p.reload(); await p.waitForTimeout(600); await go("c-hm302");
    await p.locator("#post-tq1 [data-act=opencm]").first().click(); await p.waitForTimeout(150);
    await p.locator("[data-act=helped]").first().click(); await p.waitForTimeout(150);
    if (!(await (await st()).helped.tc1)) problems.push(`${vp} helped not saved`);
    // shortcuts
    await go("home"); await p.locator("main h1").first().click(); await p.keyboard.press("Shift+Slash"); await p.waitForTimeout(150);
    if (!(await p.isVisible(".keys"))) problems.push(`${vp} shortcuts modal missing`);
    await p.keyboard.press("Escape"); await p.waitForTimeout(100);
    // room background sound
    await go("rooms"); const rl = p.locator("a[href^='#r-']").first(); await rl.click(); await p.waitForTimeout(250);
    await p.click("[data-act=amb][data-arg=rain]"); await p.waitForTimeout(150);
    if ((await p.getAttribute("[data-act=amb][data-arg=rain]", "aria-pressed")) !== "true") problems.push(`${vp} ambient sound did not start`);
    await p.click("[data-act=amb][data-arg=off]"); await p.waitForTimeout(100);
    // quiet hours, digest, readable font, icon style
    await go("prefs"); await p.locator("#st-quiet").check(); await p.waitForTimeout(150);
    await p.fill("#q-from", "00:00"); await p.locator("#q-from").dispatchEvent("change"); await p.fill("#q-to", "23:59"); await p.locator("#q-to").dispatchEvent("change"); await p.waitForTimeout(150);
    if (!(await p.locator(".bell .quiet").count())) problems.push(`${vp} quiet hours icon missing`);
    await p.locator("#st-quiet").uncheck(); await p.locator("#st-digest").check(); await p.waitForTimeout(150);
    await p.click(".bell [data-act=notif]"); await p.waitForTimeout(150);
    if (!(await p.isVisible(".digest"))) problems.push(`${vp} digest missing`);
    await p.click(".bell [data-act=notif]"); await p.waitForTimeout(100);
    await p.locator("#st-readable").check(); await p.waitForTimeout(150);
    if ((await p.evaluate(() => document.documentElement.dataset.readable)) !== "true") problems.push(`${vp} readable font failed`);
    await p.locator("#st-readable").uncheck();
    await p.click("label[for=icon-mono]"); await p.waitForTimeout(150);
    if (!(await p.locator(".logo svg path[stroke='#FFFFFF']").count())) problems.push(`${vp} icon style failed`);
    await p.click("label[for=icon-grad]"); await p.waitForTimeout(100);
    // 3D layer loaded and palette respected
    const td = await p.evaluate(() => { const el = document.querySelector(".tool-ic, .stat-ic, .cc-ic, .empty .ic, .chead-ic, .cont-ic"); return el ? getComputedStyle(el).transformStyle : "none-found"; });
    await go("more"); const td2 = await p.evaluate(() => getComputedStyle(document.querySelector(".tool-ic")).transformStyle);
    if (td2 !== "preserve-3d") problems.push(`${vp} 3D icons not applied (${td2})`);
    for (const r of ["home", "courses", "course-hm302", "plan", "prefs", "more", "badges", "skills"]) {
      await go(r, 900); // let colour transitions finish before sampling
      const bad = await p.evaluate(() => { const ok = new Set(["2,6,10", "11,21,33", "19,38,59", "36,66,143", "58,92,140", "99,167,212", "227,241,248", "255,255,255", "0,0,0"]); const out = new Set();
        for (const el of document.querySelectorAll("body *")) { const cs = getComputedStyle(el); for (const pr of ["color", "backgroundColor", "borderTopColor"]) { const m = cs[pr].match(/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/); if (!m) continue; if (m[4] === "0") continue; const k = [m[1], m[2], m[3]].map((x) => Math.round(+x)).join(","); if (!ok.has(k)) out.add(pr + ":" + k + ":" + (el.className?.baseVal ?? el.className)); } }
        return [...out].slice(0, 6); });
      if (bad.length) problems.push(`${vp} ${r} off-palette: ${bad.join(" | ")}`);
    }
    // cv
    await go("cv"); if (!(await txt(".cv-paper")).includes("Excel for business")) problems.push(`${vp} CV missing achievement`);
    await shot(p, `${vp}-en-cv.png`);
    // professor: FAQ + poll
    await go("prefs"); await p.click("#role-prof"); await p.waitForTimeout(300);
    await go("c-hm302");
    const q = p.locator(".post.t-question").first(); await q.locator("[data-act=menu]").click(); await p.waitForTimeout(100);
    await p.click(".menu [data-act=faq]"); await p.waitForTimeout(200);
    if (!(await p.isVisible(".faq"))) problems.push(`${vp} FAQ block missing`);
    await go("prof"); await p.click("[data-act=newpoll]").catch(() => problems.push(`${vp} no poll button on prof page`)); await p.waitForTimeout(150);
    if (await p.isVisible("#pl-q")) { await p.fill("#pl-q", "Quiz on Thursday or Sunday?"); await p.fill("#pl-o1", "Thursday"); await p.fill("#pl-o2", "Sunday"); await p.click(".sheet [type=submit]"); await p.waitForTimeout(200); }
    await go("c-hm301"); if (!(await txt()).includes("Quiz on Thursday")) problems.push(`${vp} prof poll not posted`);
    // university dashboard
    await go("prefs"); await p.click("#role-uni"); await p.waitForTimeout(300);
    if (!(await txt()).includes("Aggregated")) problems.push(`${vp} uni dashboard missing`);
    await shot(p, `${vp}-en-uni.png`, { fullPage: true });
    await go("prefs"); await p.click("#role-student"); await p.waitForTimeout(300);
    await go("more"); await shot(p, `${vp}-en-more.png`, { fullPage: true });
    // dark mode
    await p.click(".top [data-act=theme]"); await p.waitForTimeout(300);
    if ((await p.evaluate(() => document.documentElement.dataset.theme)) !== "dark") problems.push(`${vp} dark toggle failed`);
    await p.evaluate(() => (location.hash = "home")); await p.waitForTimeout(400);
    await shot(p, `${vp}-en-dark.png`);
    await ctx.close();
  }
  await stop();
  console.log(problems.length ? problems.join("\n") : "E2E OK");
  if (problems.length) process.exitCode = 1;
})();
