# UNYDE student prototype

A clickable, front-end-only version of the UNYDE student experience, so you can see and try the product before the AI and backend are connected. It is separate from the production app in `src/` and changes nothing there.

**Open it:** the hosted copy is on claude.ai. To run it locally from this folder, run `python3 -m http.server 8090` and open <http://localhost:8090>. A static server is needed because the browser blocks local scripts on `file://` in some setups.

| File | What it holds |
| --- | --- |
| `data.js` | **Demo data only**: university, faculty, two specializations, 31 courses with prerequisites, chapters, sample practice questions and notifications. Replace this file to use real, sourced data. |
| `i18n.js` | All interface text in Arabic and English. The name UNYDE is never translated. |
| `app.js` | Screens, routing (`#home`, `#plan`, `#course-hm302-ai`, …), the degree map, simulated chat and practice. |
| `styles.css` | Design tokens (navy, indigo, violet, success green) and layout, with light and dark themes. |

What is real and what is simulated:

- **Works on demo data:** demo-student entry with no sign-up; dashboard statistics calculated from the plan; the degree map (pan, zoom, filters, prerequisite highlighting, mark a course completed to see others unlock); course pages; the materials library and file preview; practice with grading and explanations; search in Arabic and English; notifications; profile editing, including switching specialization; settings; full RTL and LTR.
- **Simulated:** AI answers, which are labelled as simulated and only show the layout of answers and sources. The materials are placeholder files, uploading only shows a notice, and no notification or email is sent.
- State is kept in this browser only (`localStorage`). "Reset demo" in Settings restores the sample student.
