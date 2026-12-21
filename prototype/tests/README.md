# Prototype tests

Browser tests for the clickable prototype, written as plain Node scripts on [Playwright](https://playwright.dev). There's no test runner and nothing to build. Each script starts its own small static server (`serve.cjs`, gzip like a normal host) on port 8090 (set `PORT=…` to change it). Each script prints `… OK` or a list of problems, and exits with 1 if anything failed.

Run them from the `prototype/` folder. You need Node 18+ and Playwright with Chromium (`npm i playwright && npx playwright install chromium`).

| Script | What it checks |
| --- | --- |
| `node tests/e2e.cjs` | The whole app on desktop and phone. It signs in with validation errors, goes through onboarding, and opens every route in Arabic and English. On each route it checks for sideways overflow, untranslated keys and icons that did not render. Then it runs the main flows: posting, comments, the tutor, messages, reports, privacy "view as", the professor view, the command palette, the path planner, exam night, cards, rooms, the market, events, projects, settings, the palette check (only the eight brand colours) and the CV. `OUT=dir` also saves screenshots. |
| `node tests/features.cjs` | v6 and v7 features. v6: page-transition direction, focus timer, what-if, notes → cards, timetable, journey, rooms, word of the day, home layout and swipe between tabs. v7: in-place updates keep focus and typed text, UNYDE icons on and off, stars only in dark, counters, presentation mode, the offline sheet, the badge image download, Arabic number agreement, English singulars, data repair and the crash page. |
| `node tests/a11y.cjs` | Runs an [axe-core](https://github.com/dequelabs/axe-core) WCAG 2.0/2.1 A + AA audit on 33 routes in four setups: Arabic light (desktop), Arabic dark (desktop), English light (phone) and English dark (desktop). It needs axe-core: run `npm i axe-core` next to the prototype, or set `AXE=/path/to/axe.min.js`. |
| `node tests/visual.cjs` | Takes screenshots of 9 pages × 4 setups with a fixed date and no motion, then compares them pixel by pixel with `tests/baseline/`. Run it with `--update` first to save the baseline. When pages change, a diff image (changed pixels in pink) and the new screenshot go to `tests/diff/`. Baselines depend on the machine's fonts, so they stay local and are not committed. |
| `node tests/perf.cjs` | Load metrics, bytes shipped, how long each route takes to render, and the cost of a same-page update. `CPU=4` emulates a slower phone CPU. |

## Results for v7 (this machine, 21 Dec 2026)

- `e2e.cjs`: **E2E OK**.
- `features.cjs`: **FEATURES OK**, no page errors.
- `a11y.cjs`: **A11Y OK**, no WCAG A/AA violations on 33 routes × 4 setups. Before the v7 fixes, two rules failed:
  - `label-content-name-mismatch` on 132 pages: buttons and links whose aria-label did not contain their visible text.
  - `color-contrast` on 8 pages.
  An automated audit finds only part of what matters, roughly a third of WCAG issues. Keyboard-only and screen-reader passes with real users are still needed.
- `visual.cjs`: **VISUAL OK** against its own baseline. The test also caught a real regression while v7 was being built: the course row was widening the phone home page by 63 px. That bug is fixed.
- `perf.cjs` (local server, no throttling):

  | | v6 | v7 |
  | --- | --- | --- |
  | First contentful paint | 364 ms | 280 ms |
  | DOMContentLoaded | 121 ms | 90 ms |
  | Long tasks during load | 1 (52 ms) | 0 |

  - Route render, from hash change to painted frame: v6 was 63–118 ms and v7 is 53–118 ms. Most of that is the browser's own frame pacing; an idle two-frame wait alone takes about 30 ms here.
  - A same-page update (liking a post) takes about 8 ms of script and about 22 ms of main-thread work in total, including style, layout and paint.
  - v7 ships about 60 KB more JavaScript (uncompressed), because the icons are now inline instead of loaded from a CDN.
- Lighthouse 12 on the sign-in page:

  | Lighthouse | Before v7 fixes | After |
  | --- | --- | --- |
  | Simulated phone: Performance | 0 (run failed) / 63 | 76 |
  | Simulated phone: first paint | 6.0 s | 1.1 s |
  | Simulated phone: layout shift (CLS) | 0.27 | ≈0.05 |
  | Simulated phone: Accessibility / SEO | 93 / 90 | 100 / 100 |
  | Desktop: Performance / Accessibility / SEO | 89 / 100 / 90 | 92 / 100 / 100 |
  | Best Practices (both) | 100 | 100 |

  The phone figures use Lighthouse's simulated slow 4G and a 4× slower CPU. The largest remaining cost is the uncompressed size of the app scripts on that simulated network. The production app (Next.js) splits code per page, which addresses this.

Every number above comes from one machine and a local server. Compare versions on the same machine, and don't read these as what a student will see on their own phone and network.
