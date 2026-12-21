# UNYDE vision and strategy (first draft for founder review)

**Status:** proposal. The decisions marked **Founder decision** are open. Nothing here is validated with users or universities yet.

## 1. Vision in one sentence

UNYDE is the place a student opens every day to understand their degree, learn their courses and get help from the people studying the same thing, with every piece of information showing whether it is official, verified, student-made or AI-generated.

## 2. What makes UNYDE different

| Most platforms | UNYDE |
| --- | --- |
| Generic social feed | **Course-anchored** community: every post, question and group can belong to a real course in a real plan |
| AI that answers anything | AI that answers **from the course's approved files**, shows the source, and says when it doesn't know |
| Course lists | The **whole degree as a live map**: what is done, what is open, and what each course unlocks |
| Anonymous or unverified authors | Clear **trust labels**: official university, verified professor, student, AI, unverified |

The trust labels connect the three pillars. They are also hard to copy, because they depend on verification work and moderation that UNYDE already does.

## 3. Product pillars (one product, one navigation)

1. **My degree:** plan map, semester planner, progress, requirements.
2. **My courses:** materials, AI tutor, practice, and the course community (questions, discussions, announcements).
3. **Community:** a feed filtered by course, specialization, faculty and university; groups; Q&A; achievements.
4. **My day (new):** timetable, deadlines, exams, tasks.
5. **Opportunities (later):** verified internships and projects.

The community is not a separate app. It appears inside each course, and the feed gathers it all in one place.

## 4. First prioritization (preliminary)

Scores are 1 (low) to 5 (high). Complexity and risk are scored so that higher means harder or riskier. **Assumptions:** a single pilot university; about 500 active students in the first semester; a small team.

| Feature | Tier | User value | Retention | Growth | Revenue | Complexity | Risk |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Unified design system and redesign | 1 | 3 | 2 | 3 | 1 | 2 | 1 |
| Course Q&A with accepted answers | 1 | 5 | 4 | 4 | 2 | 3 | 3 |
| Course announcements from professors | 1 | 4 | 4 | 3 | 2 | 2 | 1 |
| Timetable, deadlines and exam dates | 1 | 5 | 5 | 2 | 2 | 3 | 1 |
| Semester planner on the degree map | 1 | 4 | 3 | 2 | 2 | 3 | 2 |
| Feed with academic filters | 2 | 3 | 4 | 4 | 2 | 4 | 4 |
| Communities and groups | 2 | 3 | 4 | 5 | 2 | 4 | 4 |
| Study groups (find and join) | 2 | 4 | 4 | 4 | 1 | 3 | 3 |
| Achievements | 2 | 2 | 3 | 3 | 1 | 2 | 3 |
| Flashcards from course files | 3 | 4 | 4 | 2 | 3 | 3 | 2 |
| Professor FAQ from aggregated questions | 3 | 4 | 3 | 3 | 3 | 3 | 3 |
| Verified university pages | 3 | 3 | 2 | 3 | 4 | 3 | 3 |
| Student premium (more AI) | 4 | 3 | 2 | 1 | 4 | 3 | 3 |
| University licence and dashboards | 4 | 3 | 2 | 2 | 5 | 4 | 4 |
| Verified internships | 4 | 4 | 3 | 3 | 4 | 4 | 5 |
| Cross-university research collaboration | 5 | 3 | 2 | 3 | 2 | 4 | 4 |

The full RICE table, with reach estimates, goes into `UNYDE_PRODUCT_ROADMAP.md` once the founder decisions below are made, because they change the reach and the scope.

## 5. What we will deliberately **not** build early

- Likes as a ranking signal for the whole feed, or follower counts on student profiles. These create popularity contests, which the master brief warns against.
- Professor ratings by students.
- Advertising.
- Cross-university messaging between strangers, until moderation is proven at one university.
- Any claim of a university partnership before a signed agreement exists.

## 6. Proposed execution

| Phase | Contents | Output |
| --- | --- | --- |
| **A. Design system and redesign** | Choose the visual direction; one set of tokens and components shared by the prototype and the app; a new landing page and entry screen; restyle every prototype screen | A redesigned prototype; `UNYDE_DESIGN_SYSTEM.md` |
| **B. Prototype on the real stack** | Rebuild the prototype in React, Tailwind and the app's components (static build, still demo data), so it becomes production UI | The same experience, with no throwaway code |
| **C. Community pillar (prototype)** | Course Q&A, feed with filters, groups, a post composer, reporting, blocking, trust labels, all on demo data | `UNYDE_SOCIAL_COMMUNITY_SPEC.md` and clickable screens |
| **D. Professor and day layers (prototype)** | Professor workspace, announcements, timetable and deadlines | `UNYDE_PROFESSOR_EXPERIENCE.md`, `UNYDE_STUDENT_EXPERIENCE.md` |
| **E. Strategy documents** | The remaining documents: 50 ideas, monetization, go-to-market (with real competitor research), architecture, privacy and trust, university platform, roadmap | Each needs the decisions below, and go-to-market needs research, not assumptions |
| **F. Production** | Port validated screens to the production app, add tenant scoping, then a real pilot | Tested, deployed features |

## 7. Founder decisions needed now

1. **Visual direction.** Your reference image (soft light-blue surfaces, royal blue, soft depth) and the landing-page brief (minimal, cyan `#52D6FC`, "no heavy shadows") conflict. See the design preview with options A, B and C.
2. **Landing page sections that need real facts.** The brief asks for 5 customer logos, 3 named testimonials and 3 priced plans. UNYDE has no customers, testimonials or prices yet, and inventing them would mislead students and universities.
3. **Sign-in methods.** Today it is university ID or email plus password. The reference image shows social sign-in buttons. Adding Google or Microsoft sign-in changes the privacy policy and the data UNYDE receives.
4. **Community reach at launch.** Own university only, or all universities from day one.
5. **Order of work.** The proposal above starts with A → B → C.

## 8. Decisions taken (19 Dec 2026)

The founder asked to "do what is recommended and suitable". The recommended options were applied:

| Question | Decision |
| --- | --- |
| Visual direction | **C, the blend**: soft light-blue background, white surfaces, one soft shadow, royal blue `#2F5BF5` for actions, cyan `#52D6FC` only for highlights (rings, live states). |
| Customer logos, testimonials, pricing | **Hidden** until real ones exist. No invented logos, quotes or prices anywhere. |
| Sign-in | **University ID and password only.** No Google, Discord or Facebook buttons. |
| Community scope | **Own university by default.** Communities open to all universities exist, but joining one asks for confirmation and turns on a visible privacy setting. |
| Order of work | Design system and redesign in the prototype first (done in prototype v2), then the production app. |

What prototype v2 adds, all on fictional demo content and all working in the browser only: sign-in screen, social feed (questions, achievements, photos, announcements; newest first, never ranked by reactions), communities (university, faculty, major, course, interest, cross-university), private and group messages with message requests, a LinkedIn-style profile with self-reported achievements and "view as others see it", a tutor chat that opens first when a course is tapped, a professor view with unanswered questions and anonymous topic counts (threshold of 5), a privacy center, reporting, light and dark mode, and motion that respects reduced-motion settings.

## 9. Prototype v3 (19 Dec 2026)

The founder asked to add all 23 suggested features. Prototype v3 adds them, again on demo content and in the browser only.

**Study**

- Graduation path planner with "what if I postpone" and timetable clashes.
- Exam-night tab on every course.
- Spaced-repetition review cards; wrong practice answers become cards.
- A tutor that cites a lecture and slide, suggests practice on repeated questions, and says plainly when the files don't cover something.
- Study rooms with a shared focus timer.
- Opt-in study partners that share only overlapping free times.
- Project boards.
- A printable CV.

**Campus**

- Marketplace: payment outside the app; notes must be the seller's own.
- Events with reminders and calendar files.
- Anonymous polls.
- Professor FAQ built from answered questions.
- A university dashboard with aggregates only and no group smaller than 5.

**Experience**

- Onboarding.
- Command palette (Ctrl/⌘ K).
- Accent colours and text size.
- Dark at night.
- Phone gestures.
- Loading skeletons.
- Install as an app, with an offline copy.
- Private daily streak with no public ranking.
- Focus mode.

**Trust and safety**

- Trust labels on every source of information.
- A warning before posting a phone number or email.
- Blocking of text that looks like an exam leak.

Still deliberately absent: professor ratings, public student rankings, targeted ads and showing GPA.

Still needing real infrastructure:

- verified achievements, which need an agreement with the university;
- voice in rooms;
- delivered notifications;
- real exam dates and course offerings.

See `prototype/README.md` for the full list of what is real and what is simulated.

## 10. Prototype v4: visual identity

The prototype moves to the "Dusk" palette: electric indigo, coral and magenta on a lavender background. The earlier blue stays as the "Ocean" accent.

The design layer adds:

- a signature path line and a colour and icon for each course;
- course-to-page transitions and private celebrations;
- a greeting sky that follows the time of day, optional seasons and an OLED theme;
- a display font and an option for Arabic-Indic digits;
- line illustrations for empty states;
- a private weekly activity chart and progress rings;
- self-reported achievement images, profile covers and reactions in private messages only;
- home cards you can reorder or hide, optional sounds and vibration, high contrast and wider spacing.

A university-branded theme is left out until a university approves it in writing.

## 11. Prototype v5: palette, depth and everyday helpers

The prototype now uses only eight colours: `#02060A`, `#0B1521`, `#13263B`, `#24428F`, `#3A5C8C`, `#63A7D4`, `#E3F1F8` and `#FFFFFF`.

A 3D layer covers four areas:

- page transitions;
- icon tiles;
- card tilt;
- the sign-in and opening screens.

v5 also adds every earlier suggestion that needs no outside approval:

- today's plan and "continue where you left off";
- smarter search, undo, quiet hours and voice input;
- offline saving and keyboard shortcuts;
- private badges, a semester recap and a weekly goal;
- similar-question suggestions;
- mentors, and course tips that may not mention professors;
- a skills and career map;
- a trust centre.

Still waiting for approval or partners: a link to the university's systems, verified achievements, an employer internship board, a native app widget and any paid plan.

## 12. Prototype v6: smoother flow and study habits

v6 makes moving around the app feel calm: only the content moves, the menu stays still, the direction matches where you are going, and back returns you to where you were.

It also adds tools that support a study habit without social pressure:
- a focus timer that follows you between pages;
- smart reminders sized to each task;
- a warm-up before each lecture;
- a what-if view for summer semesters;
- cards made from your own notes;
- a semester journey map;
- a sealed letter to your future self;
- a group challenge with no ranking.

Everything stays in the eight-colour palette. Anything that would need real data from others (live counts, group totals) is labelled as sample data in the demo.

Still waiting for approval: phone push notifications, calendar sync with outside accounts, direct sharing to social networks and any paid notes marketplace.

## 13. Prototype v7: polish and quality

v7 is about finish rather than new features.

Design work:
- UNYDE's own two-tone icon set;
- one type scale, with taller line height for Arabic;
- press-and-bounce feedback;
- numbers that count up;
- a quiet star field behind the dark theme;
- one share-image template;
- a presentation mode for study groups.

Quality work, which the production app should keep:
- updates that change only what changed, so typing and focus are never lost;
- Arabic number agreement and English singulars;
- stored data that is checked and repaired, never silently lost;
- a friendly error page instead of a blank screen;
- an automated accessibility audit (WCAG 2.1 AA) that now passes on every main page;
- performance measured before and after, with honest limits;
- end-to-end, feature, visual and accessibility tests kept in `prototype/tests/`.

Still waiting for approval: error reporting and usage analytics (for example Sentry), and testing with real students.
