# UNYDE prototype (v2)

A clickable, front-end-only version of UNYDE, so you can see and try the product before the backend is connected. It is separate from the production app in `src/` and changes nothing there.

**Open it:** the hosted copy is on claude.ai. To run it locally from this folder, run `python3 -m http.server 8090` and open <http://localhost:8090>.

| File | What it holds |
| --- | --- |
| `data.js` | **Demo academic data only**: university, faculty, two specializations, 31 courses with prerequisites, chapters, sample practice questions and notifications. |
| `data-social.js` | **Fictional social content only**: demo people (students and professors), posts, communities, conversations, a demo timetable and anonymous topic counts. No real person, account or conversation. "Demo University B" stands in for any other university. |
| `i18n.js`, `i18n2.js` | All interface text in Arabic and English. The name UNYDE is never translated. |
| `app.js` | Screens, routing, the degree map, feed, communities, messages, profile, professor view, privacy, simulated tutor and practice. |
| `styles.css` | Design direction C (soft light blue, royal blue `#2F5BF5`, cyan `#52D6FC`), light and dark themes, motion. |

Routes: `#home`, `#community`, `#c-<id>`, `#messages`, `#m-<id>`, `#courses`, `#course-<code>` (opens the course tutor), `#course-<code>-community|materials|practice|about`, `#plan`, `#search`, `#profile`, `#u-<id>`, `#privacy`, `#prefs`, `#prof` (professor view).

What is real and what is simulated:

- **Works in the browser on demo data:**
  - sign-in screen with validation (any ID of 4–12 digits and any password enter the demo; nothing is checked or stored, except the ID shown on the profile);
  - posting questions, achievements, photos and announcements; comments and answers; accepting an answer; "helpful"; saving, hiding, reporting and deleting posts;
  - joining and leaving communities, including the confirmation before joining one open to all universities;
  - sending messages, and accepting or declining message requests;
  - editing the profile, adding achievements, and "view as others see it", which follows the privacy settings;
  - all privacy settings, and downloading your demo data as JSON;
  - the professor view: answering questions, posting announcements, and anonymous topic counts that are hidden below 5;
  - everything from v1: degree map, materials, practice, search, notifications, Arabic and English, light and dark mode.
- **Simulated:**
  - tutor answers, which are labelled as simulated;
  - placeholder materials;
  - messages and posts, which are never sent and stay only on this device;
  - photos you add, which are kept only until the page reloads;
  - reports, which only hide the post for you;
  - notifications, which are never delivered.
- State is kept in this browser only (`localStorage`, key `unyde-demo-v2`).
