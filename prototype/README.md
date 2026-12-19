# UNYDE prototype (v4)

A clickable, front-end-only version of UNYDE, so you can see and try the product before the backend is connected. It is separate from the production app in `src/` and changes nothing there.

**Open it:** the hosted copy is on claude.ai. To run it locally from this folder, run `python3 -m http.server 8090` and open <http://localhost:8090>.

| File | What it holds |
| --- | --- |
| `data.js` | **Demo academic data only**: university, faculty, two specializations, 31 courses with prerequisites, chapters, sample practice questions and notifications. |
| `data-social.js` | **Fictional social content only**: demo people (students and professors), posts, communities, conversations, a demo timetable and anonymous topic counts. No real person, account or conversation. "Demo University B" stands in for any other university. |
| `data-campus.js` | **Fictional campus content only**: study rooms, free times for partner matching, marketplace listings, events, a project board, faculty activity totals and one poll. Dates are relative to today. |
| `i18n.js` … `i18n4.js` | All interface text in Arabic and English. The name UNYDE is never translated. |
| `app.js` | Screens, routing and all interactions. |
| `styles.css` | The "Dusk" palette (lavender mist background, electric indigo `#5A3FF0`, coral glow `#FF8A5B`, magenta `#D14FD8`). It also holds the earlier blue palette as the "Ocean" accent, plus teal and rose; light, dark and OLED-black themes; motion; print styles for the CV. |
| `manifest.json`, `sw.js`, `icon.svg` | Install-to-home-screen support and an offline copy of the demo's own files. |

Routes:

- **Main:** `#home`, `#community`, `#c-<id>`, `#messages`, `#m-<id>`, `#search`, `#more`.
- **Study:**
  - `#courses`, `#course-<code>` (opens the course tutor) and `#course-<code>-community|materials|practice|exam|about`;
  - `#plan`, `#path`, `#cards`, `#rooms`, `#r-<id>`, `#partners`, `#projects`.
- **Campus:** `#events`, `#market`.
- **You:** `#profile`, `#u-<id>`, `#cv`, `#privacy`, `#prefs`.
- **Roles:** `#prof` (professor view) and `#uni` (university dashboard), chosen in Settings.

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
  - the "Your week" chart, which counts only actions in this demo on this device.
- **Not in this demo:** verified achievements (these need a real agreement with the university) and push notifications from a server.
- State is kept in this browser only (`localStorage`, key `unyde-demo-v2`, kept so earlier demo data carries over).
