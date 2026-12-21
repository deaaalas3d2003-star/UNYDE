# UNYDE prototype (v7)

A clickable, front-end-only version of UNYDE, so you can see and try the product before the backend is connected. It is separate from the production app in `src/` and changes nothing there.

**Open it:** the hosted copy is on claude.ai. To run it locally from this folder, run `node tests/serve.cjs 8090` (or `python3 -m http.server 8090`) and open <http://localhost:8090>.

| File | What it holds |
| --- | --- |
| `data.js` | **Demo academic data only**: university, faculty, two specializations, 31 courses with prerequisites, chapters, sample practice questions and notifications. |
| `data-social.js` | **Fictional social content only**: demo people (students and professors), posts, communities, conversations, a demo timetable and anonymous topic counts. No real person, account or conversation. "Demo University B" stands in for any other university. |
| `data-campus.js` | **Fictional campus content only**: study rooms, free times for partner matching, marketplace listings, events, a project board, faculty activity totals and one poll. Dates are relative to today. |
| `i18n.js` … `i18n7.js` | All interface text in Arabic and English. The name UNYDE is never translated. |
| `app-core.js` … `app-main.js` | Screens, routing and all interactions, in six plain scripts that share one scope and load in order: `app-core` (state, helpers, routing, sign-in), `app-views` (shell and main pages), `app-design` (v4 and v5 layers), `app-flow` (v6 flow and v7 quality), `app-tools` (v3 tools and gestures), `app-main` (render, events, boot). |
| `icons.js` | The interface icons as inline SVG, generated from [Lucide](https://lucide.dev) 0.460 (ISC licence). Only the icons the app uses, so nothing is loaded from a CDN. |
| `icons-u.js` | UNYDE's own two-tone versions of the 27 most visible icons, drawn for the brand. Settings → Motion and feel can switch back to the plain set. |
| `polish.css` | v7 type scale, press feedback, star field, presentation mode, crash page and accessibility fixes. |
| `tests/` | Browser tests (Playwright): end-to-end, features, accessibility, visual comparison and performance. See `tests/README.md`. |
| `styles.css`, `depth.css` | The palette of eight colours: `#02060A` `#0B1521` `#13263B` `#24428F` `#3A5C8C` `#63A7D4` `#E3F1F8` `#FFFFFF`. No other colour is used. `depth.css` holds the 3D layer and the v5 feature styles; `flow.css` holds the v6 page flow and feature styles; `polish.css` holds the v7 additions. Light and dark themes, print styles for the CV. |
| `data-v5.js` | **Fictional** mentors (two older students, two graduates) and course tips. |
| `data-v6.js` | General study terms for the word of the day, written for the demo. |
| `manifest.json`, `sw.js`, `icon.svg` | Install-to-home-screen support and an offline copy of the demo's own files. |

Routes:

- **Main:** `#home`, `#community`, `#c-<id>`, `#messages`, `#m-<id>`, `#search`, `#more`.
- **Study:**
  - `#courses`, `#course-<code>` (opens the course tutor) and `#course-<code>-community|materials|practice|exam|about`;
  - `#plan`, `#path`, `#cards`, `#rooms`, `#r-<id>`, `#partners`, `#projects`.
- **Campus:** `#events`, `#market`.
- **You:** `#profile`, `#u-<id>`, `#cv`, `#privacy`, `#prefs`.
- **Roles:** `#prof` (professor view) and `#uni` (university dashboard), chosen in Settings.

## New in v7: design polish and quality

**Design**
- UNYDE's own icon set: 27 two-tone icons (soft fill plus outline) for the menus, home and course pages, in the same eight colours. The rest come from Lucide, now built into the app instead of loaded from the internet.
- One type scale for the whole app, with taller line height for Arabic and balanced line breaks in headings.
- Buttons and cards press in and bounce back when tapped, with a short vibration on phones that support it (only after you have touched the page).
- Numbers count up when a page opens (stats, totals, badges). They show the final value at once when the device asks for reduced motion.
- A slow star field behind the dark theme. It can be turned off in Settings → Motion and feel, and it stops for reduced motion and in presentation mode.
- One share-image template for badges and achievements: a PNG made on the device, with the UNYDE name on it. The semester recap image now uses the same fonts.
- Presentation mode (the screen button in the top bar, or the command palette): the page alone, larger and full screen, for a projector in a study group. Esc leaves it.

**Quality**
- Same-page updates now change only what changed (a small DOM morph) instead of redrawing the whole page, so typed text, focus and scroll stay put when you like a post or tick a task.
- Arabic numbers agree with the noun: "بعد يومين", "3 أيام", "11 يوماً"; English says "1 day", not "1 days".
- Saved data is checked when the app opens. A field of the wrong type is reset to its default (you see a short note), and data that can't be read is kept aside under a separate key before the demo starts fresh.
- If a page fails to draw, a friendly error page offers go back, home and reload instead of a blank screen. Resetting the demo from there keeps a backup copy first. Open `#crash-test` to see it.
- If the browser's storage is full, you are told once that changes can't be saved.
- "What works offline": the offline bar links to a short list of what works without internet and what doesn't.
- Accessibility: an axe-core audit (WCAG 2.1 A and AA) on 33 pages, in Arabic and English, light and dark, desktop and phone, now passes. Fixes: names of links and buttons match their visible text, low-contrast text in dark mode, the language button on small screens, and card faces hidden from screen readers until flipped.
- Speed: scripts load with `defer` and the web fonts no longer block the first paint. Date formatters are reused. Lighthouse on a simulated phone: first paint went from 6.0 s to 1.1 s and the layout no longer jumps when the sign-in page appears (see `tests/README.md` for the numbers and what they mean).
- The 2,700-line `app.js` is now six files by area, with no change in behaviour (all test suites pass before and after).

**Limits, said plainly**
- The DOM morph is a small hand-written one, not a framework. Moving to Next.js (the production app) replaces it.
- Without internet the brand fonts fall back to the device's fonts. Voice input needs the internet. On touch screens the home layout is reordered with the arrow buttons rather than by dragging.
- Error reporting and usage analytics (for example Sentry) and testing with real students need approval first, so they are not in the demo.

## New in v6: smoother page flow and more study tools

**Page flow**
- Only the page content moves between pages. The sidebar, top bar and bottom bar stay still, and the active menu item glides to its new place.
- The direction follows the navigation: going deeper slides forward, going back slides back (mirrored in Arabic), and course tabs use a shorter, lighter slide.
- The page you return to keeps its scroll position. The old 3D page entrance no longer plays on top of the transition, so nothing animates twice.
- On a phone you can swipe between the bottom bar tabs. Posts keep their own swipe to save, and the screen edges keep swipe back.
- Browsers without view transitions get a light fade-in. All motion stops when the device asks for reduced motion.

**Practical**
- A floating focus timer (Pomodoro) that keeps running on every page, with pause, plus 5 minutes, a small mode and a break. Press `f` to start or pause it.
- What if?: on the graduation path, turn on summer semesters and see the estimated finish term change.
- Cards from my notes: paste lines such as `term - meaning` and they become review cards. Simple line splitting, no AI.
- My week: the sample timetable plus classes you type in from your registration slip. Reading a photo of a timetable is not in the demo.
- Smart reminders: bigger tasks say to start earlier (exams 5 days before, quizzes and projects 3, assignments 2).
- Before the lecture: within an hour of a class, home shows the last chapter, the summary and a 3-minute warm-up.

**Creative**
- Semester journey: the 16 weeks as a tilted 3D map. A week lights up when you studied in it.
- A letter to future you, sealed until the end of the semester (you can open it early).
- A group challenge on the study rooms page: one total for the group, no ranking and no names.
- A silent study hall: join and the focus timer starts. The count of others is sample data and says so.
- Word of the day from your field, with three choices.

**Look and design**
- Colours follow the time of day (dawn, day, dusk, night), using the same eight colours.
- A colour for each major, used on page titles and the active menu item.
- A small 3D cube character in empty states, a turning 3D cube on each course page, and a splash logo that builds itself in layers.
- Avatar frames unlocked by study badges only. They can't be bought.
- Home widgets can be dragged into a new order in the layout sheet and set to small, medium or large.
- New settings card, "Motion and feel", for the time-of-day colours, the major colour, swipe and soft sounds.

## New in v5: one blue palette, 3D motion and everyday helpers

**Look.** Only the eight palette colours are used, in light and dark mode. Status is always shown with an icon as well as colour. The 3D layer:

- pages turn in depth when you move between them;
- windows tilt up into place, and notifications flip in;
- icons are glossy tiles that turn in space on hover;
- the current menu icon flips;
- cards tilt under the mouse;
- course rings and badges turn like coins;
- the week chart has 3D bars, and confetti tumbles;
- sign-in and the opening screen show a turning 3D blossom;
- the home greeting is a dark sky with a glowing horizon that moves with the pointer.

Everything stays still with "reduce motion".

**Easier to use**

1. "Continue where you left off" on home.
2. Smarter search: it tolerates spelling mistakes and spaces inside course codes ("hm 302"), and understands Arabic typed in English letters ("taswee2").
3. "Undo" after deleting a post, hiding a post, removing a listing, deleting a task or rating a card.
4. Quiet hours and a daily summary of notifications.
5. Voice input, off by default. The settings explain that the browser may send the audio to its own service.
6. An easier-to-read font.
7. Keyboard shortcuts (press `?`).
8. Saving a course to read offline.
9. Windows on phones slide up with a handle, and the bottom bar is frosted glass.

**Looks and feel**

1. Cover art for each course.
2. Private badges, with no leaderboard.
3. Background sounds in study rooms (rain, deep noise, waves), made in the browser.
4. A choice of app icon style. It changes the icon in the app and the tab; the icon of an installed app can't change.
5. Big moments get a large calligraphic message.

**A stronger experience**

1. Today's plan: three tasks, chosen once a day.
2. A weekly goal (3, 5 or 7 active days).
3. A prompt when a quiz is within five days.
4. A semester recap story that can be saved as an image. It is self-reported.
5. Similar questions are suggested while you write a question.
6. "This helped me" on answers to your own question, with no public count.
7. Mentors: older students and graduates. Both sides opt in, and a mentor sees only your name, major and year.
8. Tips from students who finished a course. They are about the course only: tips that mention a professor are refused, and the rest wait for review.

**More value**

1. A skills and career map built from course names, marked as a suggestion and not official guidance. It also adds a "skills from completed courses" section to the CV.
2. A trust centre that says what is kept, what is never done, and who sees what.

**Not included, because they need approval or real partners:** a link to the university's learning system or registration, verified achievements, an internship board with real employers, a home-screen widget in a native app, and a paid plan.

## New in v4: Dusk colours and design layer

1. **New default colours.** "Dusk" replaces the blue palette, which stays available as the "Ocean" accent. The logo, icon and install colours follow it.
2. **Identity:**
   - a signature dashed "path line" under page titles and across the home greeting;
   - every course has its own colour and an icon picked from its name, used on its story ring, card and page header;
   - avatars get a geometric pattern from the person's name.
3. **Motion:**
   - opening a course morphs its circle or icon into the course header (View Transitions, where the browser supports them);
   - a short logo splash once per session;
   - private celebrations (confetti) when a course is marked done, an exam checklist is complete or the day's cards are finished;
   - all motion is skipped with "reduce motion".
4. **Time and seasons:**
   - the home greeting shows a sky that follows the time of day (morning, day, evening, night);
   - optional seasons (exams, graduation, Ramadan) are off by default;
   - a true-black OLED theme.
5. **Type:**
   - Readex Pro for headings;
   - tabular numbers;
   - an option for Arabic-Indic digits (١٢٣) in Arabic, which leaves course codes and typed text alone.
6. **Illustrations:**
   - line drawings for empty states and onboarding;
   - a slowly moving colour mesh on sign-in.
7. **Data:**
   - "Your week" is a private chart of what you actually did in the demo (for example practice, review cards, tutor questions, posts and finished room sessions). Opening the app does not count.
   - Every course card has a progress ring.
   - The map shows a progress bar per year.
8. **Social:**
   - an achievement can be downloaded as a 1200×630 image, marked "self-reported";
   - six profile covers;
   - reactions in private messages only, never public counts.
9. **Customisation:**
   - reorder or hide home cards;
   - optional sounds (off by default) and vibration;
   - high contrast and wider spacing.

A university colour theme is not included: it would need the university's written approval.

## New in v3

1. **Graduation path:** suggests next semester's courses within 12/15/18 credit hours, avoiding timetable clashes and preferring courses that unlock others. It estimates the semesters left and answers "what if I postpone this course?".
2. **Exam night**, a tab on every course: countdown to a demo exam date, chapter checklist, summaries, 10-question practice, review cards, and the most-asked questions.
3. **Review cards** with spaced repetition (Again / Hard / Good / Easy). Questions you get wrong in practice become cards automatically.
4. **Smarter tutor:**
   - it cites a lecture and slide;
   - it suggests practice when you ask about the same chapter three times;
   - it says plainly when the files don't cover a question, and offers to ask the course community with the question filled in.
5. **CV**, made from the profile, with "Download PDF" through the browser's print window. Achievements are labelled self-reported.
6. **Study rooms** with a shared 25/5 focus timer and room chat. Voice is shown as unavailable in the demo.
7. **Study partners**, off until you turn it on. Matches show only the free times you share.
8. **Marketplace** for books, your own notes and tools. Notes require confirming they are your own. You contact the seller by message, and payment happens outside the app.
9. **Events**: "I'm going", reminders that appear in notifications, and a real `.ics` file to add to your calendar.
10. **Project boards** with a team, files and a three-column task board (add, move, delete).
11. **Private daily streak.** No public ranking.
12. **Three-step onboarding**: specialization and year, completed courses, communities. It can be skipped.
13. **Command palette** (Ctrl/⌘ K or the search button): jump to any page, course, person or community, or "ask \<question\>" to send it to a course tutor.
14. **Appearance:**
    - four accent colours and a larger text size;
    - "dark at night" (7 pm–6 am);
    - a note that a university theme needs the university's official approval.
15. **Phone gestures:**
    - swipe a post sideways to save it;
    - swipe from the screen edge to go back;
    - press and hold a course for quick actions.
16. **Loading skeleton** on entry and friendlier empty states.
17. **Install as an app** (PWA), with an offline banner and a notification-permission button that reports honestly when it isn't available.
18. **Professors turn answered questions into a course FAQ**, shown in the course community.
19. **Anonymous polls**: professors create them and students vote. Results show only percentages.
20. **University dashboard** (role "University"): aggregated numbers only, no individual students, and no group smaller than 5.
21. **Trust labels**: Official, Professor, Student, AI, Not verified, Sample data and Self-reported, explained on the privacy page.
22. **Focus mode**: hides feeds, messages, campus pages and notification badges; keeps courses, tutor and reviews.
23. **Moderation before posting**:
    - a phone number or email triggers a warning, with "Edit" or "Post anyway";
    - text that looks like an exam leak is blocked.

    This applies to posts, comments, messages, room chat, listings and polls.

## What is real and what is simulated

v6 notes: the silent study count and the group challenge total (apart from your own part) are sample numbers. Semester dates, the journey weeks and "last chapter" are demo estimates. The letter, timer, frames and word results are saved only on this device.


- **Works in the browser on demo data:** everything listed above and everything from v2:
  - sign-in validation;
  - posts, comments and answers;
  - communities, including the cross-university confirmation;
  - messages and message requests;
  - profile and "view as";
  - privacy settings and the data export;
  - the professor view;
  - the degree map, materials, practice, search, Arabic and English, and light and dark mode.
- **Simulated:**
  - tutor answers, labelled as simulated;
  - placeholder materials;
  - messages, posts, listings, rooms and projects, which are never sent and stay only on this device;
  - photos you add, which are kept only until the page reloads;
  - reports, which only hide the post for you;
  - notifications and reminders, which are never delivered outside this page;
  - voice in study rooms, which is not available;
  - payments, which UNYDE never handles;
  - the university dashboard's numbers, which are demo totals;
  - exam dates, which are demo dates;
  - the graduation estimate, which uses the sample plan rather than real course offerings;
  - the achievement image, which is made in your browser and only downloaded; nothing is posted or verified;
  - the "Your week" chart, which counts only actions in this demo on this device;
  - mentors, graduates and course tips, which are fictional; mentor requests are never sent;
  - the semester recap and badges, which count only what you did in this demo on this device;
  - the skills and careers map, which is a suggestion from course names.
- **Not in this demo:** verified achievements (these need a real agreement with the university) and push notifications from a server.
- State is kept in this browser only (`localStorage`, key `unyde-demo-v2`, kept so earlier demo data carries over).
