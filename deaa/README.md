# DEAA® — Independent Creative Portfolio

3D Artist. Graphic Designer. Always Learning.

The personal portfolio of DEAA, in English and Arabic: a full-screen editorial
home page (“I’m DEAA” set large behind the portrait, glass panels on a metallic
background), plus Work, About and Contact pages. The domain root is the QR
code target for the printed business card.

This app lives in `deaa/` and is independent of the UNYDE platform in the
repository root (its own `package.json`, config and build).

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js 16.5 (App Router, Turbopack), React 19.3, TypeScript |
| Styling | One hand-written design system: `src/app/globals.css` (CSS variables, container queries, logical properties for RTL) |
| Motion | `motion` (Framer Motion) with `LazyMotion` |
| Fonts | Bodoni Moda (display), Inter (text), IBM Plex Sans Arabic (Arabic text), Reem Kufi (Arabic headings); self-hosted with `next/font/local` |
| Icons | Official brand marks from Simple Icons (CC0), inlined as SVG |
| Images | `next/image` (AVIF / WebP, responsive sizes) |
| Contact delivery | Resend HTTP API (no SDK) |
| QR | `qrcode`, verified by decoding with `jsqr` |

### Font substitutions

The brief names **Cravelo DEMO** for display type and **Neue Montreal** for
text. Neither can be used here: Cravelo DEMO is a demo font without a licence
for a public website, and Neue Montreal is a paid font. The site uses:

- **Bodoni Moda** (SIL Open Font License) for the home title, DEAA® and headings:
  the closest free high-contrast editorial display face.
- **Inter** (SIL Open Font License) for text, a neutral grotesque close to
  Neue Montreal.
- **Reem Kufi** (SIL Open Font License) for Arabic headings, a modern Kufi
  that pairs with Bodoni Moda; Arabic text stays in IBM Plex Sans Arabic.

To switch to the licensed originals later, put the `.woff2` files in
`src/fonts/` and change the two `localFont` calls in `src/lib/fonts.ts`. Then
check `--title-em` at the top of `globals.css`: it is the width of the home
title ("I’m DEAA") in ems of the display face, and keeps it filling the panel.
Change it too if you change the title text in `src/i18n/en.ts`.

### Assets

| File | What it is |
| --- | --- |
| `public/assets/background/metallic.jpg` | The background image named in the brief, from framerusercontent.com, converted to JPEG. **It comes from the Framer template's author: confirm you may use it, or replace it with your own image under the same name.** |
| `public/assets/portrait/deaa-original.png` | The portrait you supplied, unchanged. |
| `public/assets/portrait/deaa-cutout.png` | The same photo with the background removed (BiRefNet portrait model). Only the transparency was added; no pixel of the face or clothes was edited. The page softens the cropped top of the hair and the bottom edge with a CSS gradient mask. |
| `public/assets/portrait/deaa-editorial.jpg` | The earlier portrait (white sunglasses). Not shown any more (taken off the About section at your request); the original file is kept. |
| `public/assets/projects/` | Put project images here, one folder per project. |

## Where to change things

| What | File |
| --- | --- |
| Email, WhatsApp, social links, location, age, clock time zone, images | `src/config/site.ts` (a link set to `null` is hidden everywhere) |
| All interface text, English | `src/i18n/en.ts` |
| All interface text, Arabic | `src/i18n/ar.ts` (the type checker refuses a missing key) |
| Portfolio projects | `src/content/projects.ts` |
| Colours, glass, margins | top of `src/app/globals.css` |

**Age.** The home page shows `age` from `src/config/site.ts` (now 23). It is a
fixed number, so change it on each birthday. It counts up from 00 when it
comes into view: right after the name on wide screens, and on a phone only once
you scroll down to the second panel. Height (183 cm) and weight (60 kg) are
`height` and `weight` in the same file, shown under the descriptor, counting
up the same way.

**About page text.** One paragraph, made of your own facts: Hotel Management
at The Hashemite University, Food & Beverage at a four-star hotel, 3D and
graphic design, the app, AI automation. (The "How I work" notes, which were
written for the layout and not by you, are gone.)

**LinkedIn and Telegram** are defined with `url: null`. Paste the real URL in
`src/config/site.ts` and the link appears on the Contact page.

### Adding a project

1. Put the images in `public/assets/projects/<slug>/`.
2. Add an object to `projects` in `src/content/projects.ts`: title, category,
   summary, cover, gallery, and optionally year, description, a `video`
   (the full `film.mp4` and a small first frame), `brands: true` for
   work showing real brands (labelled as personal work, not affiliated), creative
   direction, tools, credits, details and process steps (each text in `en`
   and `ar`). Set `conceptual: true` for concept work; it is then labelled
   "Conceptual work".
3. Rebuild. The project appears on the Work page, gets `/en/work/<slug>` and
   `/ar/work/<slug>`, joins the sitemap, and is linked to its neighbours.
   Projects with a video join the Showreel (reels); the others join Posters.
4. After adding or changing pictures, run `npm run blur`: it writes the tiny
   blurred copies (`src/content/blur.ts`) shown while each picture loads.

The site has seven real projects: three 3D films (Toyota Supra, Ford
Mustang, Mercedes-AMG) and four 3D posters (ZOO, 魔鬼妓女, 蒙面的,
過度思考). The Red Bull concept ad was taken off the site on request (its
files are in the git history). The texts describe only what is visible; no
client, year or tool is invented (only ZOO shows a year, 2023). The car
films are marked as personal 3D work, not commissioned by or affiliated with
the brands.

Media, made from the originals with ffmpeg:

- `film.mp4`: the full film, 720 × 1280, with its sound, for the reels and
  the project page on screens wider than 640 px (the original, unchanged);
- `film-sm.mp4`: the same film at 540 × 960 for phones (H.264, CRF 29, AAC
  80 kbps, fast start), about half the size: Supra 5.3 → 2.8 MB, Mustang
  2.1 → 1.1 MB, AMG 2.1 → 1.2 MB. The browser picks the copy through
  `media` on the video's `<source>`s (`film-sources.tsx`); a browser that
  ignores it takes the original;
- `poster.jpg` and `still-N.jpg`: frames at 1080 × 1920; `poster-sm.jpg`, 540 px,
  the reel's first frame;
- posters: 2000 px JPEG.

If no project is listed, the Work page shows an honest "being curated" state.

## Pages

| Path | Content |
| --- | --- |
| `/` → `/en` or `/ar` | Home, one page: the first screen (one glass panel on wide screens, two stacked panels on phones and tablets), then the Work, About and Contact sections one after another. On the home page the Work section is a glimpse (the featured work, the app in progress and the films) ending in an "All the work" button; the scenes, prints and disciplines are on the Work page |
| `/[lang]/work` | Work: the app in progress, Showreel (3 films as reels), Posters (4, sliding sideways), disciplines |
| `/[lang]/work/[slug]` | A project: the film with controls and sound (or the poster), details, gallery with lightbox |
| `/[lang]/about` | About: one paragraph, the interests as a ticker, the path (five steps, a plain list) |
| `/[lang]/contact` | Contact: email, the direct links, the 3D business card (the message form is off until it is connected) |

Navigation: one floating glass bar at the bottom of the screen, on phones and
wide screens alike; it drops out of the way while the page scrolls and
springs back up as soon as it stops (`src/lib/bar-hide.ts`), with no menu to open: the deaa logo, Home, Work, About
and Contact (Home is lit at the top of the home page, so the bar always
shows where you are), then the language switch. The light / dark switch and
the interface sounds are at the foot of every page, two small pills under
the last panel (`src/components/site-foot.tsx`). The bar's
links lead to the sections of the one-page home and glide there
(`src/lib/nav-spy.ts`); as you scroll, the section on screen is lit in the
bar and its marker slides under it. The separate pages `/work`, `/about` and
`/contact` still exist (old links and project pages keep working), each
holding the same section (`src/components/sections/`).

## Simpler, shorter (this round)

The home page went from about 20 screens to about 10 on a phone (iPhone 13
size, measured), and from 926 words to about 580, with every fact still
there once:

- About: one paragraph instead of five (the last three said nothing new);
  no "Now" list (all of it is in the path); the path as a plain list (no
  story holding the screen); no "How I work"; the interests only as the
  ticker (the same words were also listed below it).
- Work: the films' note is "3D films."; the app card says "Still in
  progress."; the note about brands is said once.
- Contact: no message form (it was not connected; it comes back when it
  is) and no separate Copy email button (the email is in the list).
- No small word above each section's title and no "02 / 04": the bar
  already says where you are.
- The bar is at the bottom again, and steps aside while the page scrolls.

## The designs on the home page

The designs are back on the home page, under the films (no need to open Work):
they slide past sideways as the page scrolls down, all the same square (a wide
one, like the two heads, is cut to its middle; the magnifier opens it whole), and the
page takes the colour of the one in the middle. The row measures itself again
once its prints have loaded, so it slides its full length in both languages.
On a phone the glass covers nearly the whole page, so the glass itself takes
the colour too, and a glow of the design in the middle stands behind the row.
The colour is each design's own set colour (projects.ts): the average of the
picture is mostly the white or grey of its studio and hardly shows. What
follows the row comes up under it as it ends (no half screen of nothing). The
home page has no "Posters" label and no row / grid switch. The Work intro says
what is there: "3D films and posters, made by me." 

## Publishing on Vercel

The site is published by Vercel from this repository: project
`deaa.alasad`, Root Directory `deaa`, production branch
`claude/modest-franklin-jimjpk`. Every push to that branch deploys the site
on its own. Once the address is confirmed, set `site.qrUrl` in
`src/config/site.ts` to it and run `node scripts/cv.mjs`, so the card's QR
and the CVs point at the live site.

## Languages and the CV

The CV's contact lines are links in the PDF (email, WhatsApp, Instagram,
the site), and a QR at the foot of the dark panel opens the site for a
printed copy. Study years: 2024 – 2028 (expected). The Arabic CV writes
numbers in Western digits, like its phone number. The files are named
`Deaa-Alasad-CV-EN.pdf` and `Deaa-Alasad-CV-AR.pdf`; the earlier
`/cv/DEAA-CV-en.pdf` and `-ar.pdf` redirect to them (next.config.ts).
Search engines get the full name: page titles say "Deaa Alasad (DEAA)" or
"ضياء الأسعد (DEAA)", and the Person data names him Deaa Alasad, also
known as DEAA and ضياء الأسعد.

The CV is headed by the name on one line, centred, in the site's
heading faces: "Deaa Alasad" in Playfair Display (scripts/fonts, SIL OFL) on the English CV, "ضياء الأسعد"
in Reem Kufi on the Arabic one, with a soft halo so it reads over the hair.
The portrait's top edge (the source photo is cut through the hair) sits
under the letters and fades in, so the cut never shows; no dash; the photo (the home portrait, black and white) fills the top of the
side column as a rectangle, and the dark panel under it starts on a
straight edge. `photos/` holds formal photos DEAA
sent, cropped to hand over (35 × 45 mm at 600 dpi, and head and shoulders);
the CV does not use them.

WhatsApp links open the chat with a first line already written in the
page's language (`hrefFor` in `src/config/site.ts`). The icon at the end of
the bar shares the site: the phone's share sheet where there is one, otherwise
it copies the link and says "Link copied".

About lists the two languages under the path (Arabic, the mother tongue;
English, good), from `about.languages` in `src/i18n`. The last thing on the
contact section, and so on the one-page home, is a button that downloads the
CV as a one-page A4 PDF in the page's language (`public/cv/Deaa-Alasad-CV-EN.pdf`,
`public/cv/Deaa-Alasad-CV-AR.pdf`). Both are rendered by `node scripts/cv.mjs` with
the site's own fonts and the same portrait as the home page; every line in
them is already on the site, and the portfolio address printed on them is
the card's QR address (`site.qrUrl`). Run the script again after changing
any of those facts, or the address once the site has its own domain.

## The bar while the page scrolls, and the language at the foot

The bar is glass all through, the same glass as the panels (a clear tint, a
light edge, a thin shine along its top and a strong blur behind it), with no
dark band under it on phones. Note for checking it: headless Chromium at a
device scale of 3 draws no backdrop blur at all, even on a plain test page;
take screenshots of the bar at a scale of 1 or 2.

The bar no longer leaves the screen while the page scrolls: it shrinks to a
clear glass capsule, the logo and the name of the section on screen
(`.dock__now`), and when the page stops it opens again with a small spring
(`html[data-barhide]`, set by `src/lib/bar-hide.ts`, styled in
`globals.css`). The language switch has left the bar: it is the third pill
at the foot of every page, after the theme and the sounds, and reads in the
language it leads to ("العربية" on the English pages, "English" on the
Arabic ones; `src/components/foot-lang.tsx`).

## The owner's words under the prints

A print can carry `quote` in `src/content/projects.ts`: the owner's own line
for the piece, as he posted it (every print; the three with Chinese titles carry lines he chose from suggestions). It is
shown under the print, in the display face and in quotes, in place of the
print's name, in both languages (the words are his, in English). The name
stays the work's page title and the label of its magnifier. In the row the
words wrap within the print's width (`contain: inline-size`) instead of
widening it.

## The Path: the station in the middle stands forward

On About, the station of the Path nearest the middle of the screen lifts out
of the list as a glass card (its dot lit), and the next takes its place as the
page scrolls (src/lib/path-lift.ts). With a mouse, the one under it lifts
instead. It lifts from the dot's side, so the dot stays on the line and a wide
row stays inside the panel. Off with reduced motion.


Only a real mouse lifts the station under it (`@media (hover: hover) and
(pointer: fine)`): on a phone a tap used to leave its station lifted beside
the one in the middle of the screen, so two cards showed at once.

### Films on a touch screen

From the owner's screen recordings: on a phone or tablet the page now
scrolls freely among the films, as it does everywhere else, and the film in
the middle of the screen plays (with its sound once the page has been
touched). Nothing steers a swipe any more: no snapping among the films, no
landing on a film, no catching a swipe coming back to them. Each of those
fought the iPhone's own scrolling: the screen stuck between two films for
up to 3 s, and swipes on the designs below the films (or on the heading
above them) pulled the page back to the last (or first) film. With a mouse
or trackpad, a swipe still moves exactly one film.
## Run locally

```bash
cd deaa
npm install
npm run dev            # http://localhost:3000
npm run build && npm start
```

Checks:

```bash
npm run typecheck
npm run lint
BASE_URL=http://localhost:3000 npm run test:e2e   # against a running build
```

`node scripts/brand-assets.mjs` regenerates the favicons, app icons and the
Open Graph image (`public/og-image.jpg`) from the fonts, the background and
the portrait.

## Environment variables

Copy `.env.example` to `.env.local` (locally) or set them in the hosting
dashboard.

| Variable | Needed for | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | canonical URLs, Open Graph, sitemap | e.g. `https://deaa.com`. On Vercel it can stay empty: the production domain is detected from `VERCEL_PROJECT_PRODUCTION_URL`. |
| `RESEND_API_KEY` | the contact form | Without it the form is shown disabled with a clear notice, and visitors are sent to email and WhatsApp. It never pretends to send. |
| `CONTACT_TO_EMAIL` | the contact form | Defaults to `deaa.alasad.nft@gmail.com`. |
| `CONTACT_FROM_EMAIL` | the contact form | A sender on a domain verified in Resend, e.g. `DEAA Website <hello@your-domain.com>`. With the default `onboarding@resend.dev`, Resend only delivers to the email that owns the Resend account. |

The form checks input in the browser and again on the server (same rules,
`src/lib/contact.ts`). Spam protection: a hidden honeypot field, a minimum
fill time, a same-origin check, a 20 KB body cap and a per-IP limit of 5
messages per 10 minutes. On serverless hosting that limit is kept per
instance; for a hard limit, add a shared store such as Upstash Redis.

The form is on the contact page (under the links, before the CV) only
when `RESEND_API_KEY` is set; without it the page has no form at all. To
switch it on: sign up at resend.com with deaa.alasad.nft@gmail.com (with
the default sender, Resend delivers only to its account's own email), make
an API key, add it in Vercel (Settings, Environment Variables) as
`RESEND_API_KEY`, and redeploy.

**Rebuild after setting `RESEND_API_KEY`**: the pages are static, so whether
the form is enabled is decided at build time.

## Deploy (Vercel)

1. Push the repository to GitHub (already done for this branch).
2. In Vercel: **Add New → Project**, import the repository, and set
   **Root Directory** to `deaa`. The framework (Next.js) is detected.
3. Add the environment variables above (at least `RESEND_API_KEY` and
   `CONTACT_FROM_EMAIL` if the form should send).
4. Deploy. Then attach the permanent domain under **Settings → Domains**, and
   set `NEXT_PUBLIC_SITE_URL` to it and redeploy.

Any Node.js host also works: `npm run build && npm start` (Node 20.9+).

## QR code for the business card

The card on the Contact page has a **real** QR on its back, drawn soft like
the reference: the three corners as rounded squares, the other modules as
dots, and dots that touch joined into short soft lines (`softPath` in
`src/lib/qr.ts`; error correction L, 29 × 29). Each dot covers the centre of
its own module, so a reader sees the same code. The tests decode the code as
the page draws it, at 320 px and 140 px.

It points to `qrUrl` in `src/config/site.ts`: the live site,
https://deaaalasad.vercel.app (confirmed by DEAA, 30 Dec 2026). If the site
moves to another domain, put that there, rebuild and run
`node scripts/cv.mjs`: the code and the CVs change with it, and printed
cards should use the new one. With
`qrUrl: null` the card goes back to a placeholder that scans to nothing.

For print, only after the production URL is live:

```bash
cd deaa
npm run qr -- https://your-permanent-domain.com
```

The script refuses `http://`, `localhost`, private addresses and Vercel
preview URLs. It requests the URL first and stops if it does not answer. It
then writes:

- `qr-output/deaa-qr.svg`, vector, for printing
- `qr-output/deaa-qr.png`, 2048 px, for sharing

It decodes the PNG to confirm it contains exactly that URL. Settings: error
correction Q, 4-module quiet zone, near-black on white. Print it at 20 mm or
larger, keep the white margin, and scan the printed proof with an iPhone and
an Android phone before ordering cards.

Encode the domain root (`https://your-domain.com`): visitors land on the
English or Arabic page according to their phone's language, and a manual
choice is remembered.

## How it works

- **Routing.** `/en` and `/ar` pages are static. `src/proxy.ts` rewrites
  locale-less paths (the QR target `/`) to the visitor's language without a
  redirect hop: the saved choice (the language switch), otherwise English, whatever the browser's language.
- **Layout.** Margins are 8 px on phones (up to 640 px wide; 16 px up to
  810 px), 44 px from 810 px, and up to 160 px on wide screens (the home
  panel is 1120 px wide at 1440 px). On phones the glass has 18 px inside
  (24 px elsewhere), the films run edge to edge of the
  screen as in a reels app, and the "My app" card has no border, only a
  slightly lighter ground: one frame fewer. Text keeps 18-20 px from the edge. The home
  composition sizes the title and the portrait with container query units, so
  the title always fills the panel and the portrait always overlaps its middle.
- **Motion.** The home title appears letter by letter (from low opacity, 10 px blur
  and 10 px down, 1.2 s each); the portrait scales from 0.9 to 1 over 2 s; the
  statement, introduction and DEAA® appear word by word; Instagram, Email and
  the location follow one after another. With `prefers-reduced-motion` the
  page is at rest from the first paint.
- **Details.** On the home page the age counts up from 0 to 23 (fast at
  first, settling softly) and a live clock shows the time in Amman. With a mouse, a soft light follows the pointer across
  the glass, the title and the portrait drift a little in opposite
  directions, and each letter of the title gains weight under the pointer.
  The background moves very slowly on large screens, a fine grain sits over
  everything, the marker in the bar glides to the current page, pages
  cross-fade with React `<ViewTransition>`, and the About page has a slow
  ticker of interests. Touch
  screens get none of the pointer effects; reduced motion stops all of it.
- **More motion.**
  - A short intro plays on the first visit only (remembered in the browser): the "deaa" logo draws
    itself stroke by stroke, a line draws, and the curtain lifts. It never
    blocks clicks.
  - The "deaa" logo (`deaa-mark.tsx`, the same drawing as on the card) is in
    the bar on every page and on the browser and app icons.
  - **Smooth scrolling** (`smooth-scroll.ts`): with a mouse wheel the page
    glides and eases to a stop. Among the reels, one turn of the wheel (or
    one trackpad swipe, however long it coasts) or one arrow, Page or space
    key moves exactly one film. Touch, the scrollbar and links keep the
    browser's own scrolling; off with reduced motion.
  - Titles (the films', the next work's) rise word by word from behind a
    mask (`rise.tsx`); Arabic words stay whole.
  - At the top or bottom of a page the mouse wheel stretches it a little,
    like a rubber band, and it springs back (`smooth-scroll.ts`). The glide
    is for the notches of a mouse wheel only: a trackpad scrolls natively,
    so nothing is added to its own coasting.
    Among the films a trackpad swipe still moves exactly one film; coming
    into them, it first lands on the nearest film ahead, never past it.
  - On every page the bar drops out of the way while the page scrolls and
    springs back when it stops (and stays while one of its links glides
    the page to a section).
  - On laptops and desktops a film stands almost the full height of the
    screen (`--screen-h: calc(100svh - 40px)`), up to 600 px wide.
  - The thin rules between rows (the path, facts, disciplines, the
    contact links) draw themselves from the start of the line to its end,
    right to left in Arabic, as they come into view (`lines.ts`).
  - Depth on the home page: the background drifts against the mouse or the
    phone's tilt, a soft light sits behind the portrait, the portrait is
    nearest; the photo itself is untouched.
  - The background breathes: soft light drifts across it over about a
    minute.
  - Each print glows in its own colour under the mouse, with Tab, and on
    phones while it is in the middle of the row.
  - The colour of the work on screen runs through the details: the dots, the
    bar marker, text selection, and a hairline along the
    top that shows how far down the page you are.
  - While a film plays, the grain thickens a little and the edges of the
    screen darken, like a cinema.
  - Every project picture shows a tiny blurred copy until it has loaded.
  - Pages change with a soft wipe from the bottom.
  - The age rolls like an odometer.
  - A glint runs across DEAA® once, and again under the mouse. A band of
    light crosses the glass when a page opens.
  - With a mouse: a ring follows the pointer and grows over links (with
    "Open", "View" or "Flip" where useful), buttons lean towards it
    (magnetic: the home buttons, every `.btn`, the back link, the sound
    button and the next-work arrow), and link text decodes on hover.
  - On phones, scrolling past the first panel lifts the title and settles the
    portrait. Taps give a short vibration where the browser allows it
    (Android). The portrait follows the tilt of the phone; on iPhone, after
    one tap on the photo and the visitor's permission.
  - Inner pages end with a large DEAA® that fills in as it scrolls into view.
  - Typing "deaa" on the keyboard sends a burst of stars.
- **Light mode.** The sun / moon button at the foot of the page switches to a light theme
  that grows from the button. It is saved in the browser and applied before
  the first paint.
- **Hospitality touches.**
  - The contact page has a 3D business card after the reference: a matte
    black card with the white lowercase "deaa" logo (drawn as SVG: round
    letters that run into each other, each cut from the one before), and
    "Better Call DEAA" and 00962781205234 in small type under it. It floats
    at an angle over its soft shadow and leans towards the mouse; a band of
    light slides across it as it tilts (slowly on its own on touch screens)
    and the logo looks pressed into the board. A click (or Enter / Space)
    turns it over smoothly to the back, where there is only the QR code. It
    also turns by hand (`card-turn.ts`): drag it with the mouse any way, or
    swipe it sideways with a finger (up and down still scrolls the page),
    and it follows in 3D, then lands on the nearer face, carried by the
    speed of the throw. No Share. (Save my contact is on the home page.)
  - About has "Path": Food & Beverage at Geneva Hotel, a
    four-star hotel (August 2025 to October 2026, as the hotel's
    experience certificate states), Hotel Management at The Hashemite University (Bachelor's,
    year 3), 3D and graphic design, AI automation, and the app in progress.
  - Work: the posters are framed prints that lean towards the mouse and
    catch the light; scrolling down, the section holds still and the prints
    slide past sideways (`hscroll.ts`), each turning a little towards the
    middle as a streak of light crosses it. A print reached with Tab is
    brought on screen. With reduced motion they stay a grid.
- **Film.** Plain DOM code in `src/lib/`, so the static preview runs the same
  code. The video files are untouched.
  - **Reels** (`reels.ts`). The films are one per screen, down the Work
    page. The one in the middle plays by itself, in full and with its sound;
    scroll on and the sound moves to the next. Pressing the picture pauses
    or plays it; the sound button mutes every film (remembered for the
    visit). Browsers let a page play sound only after the visitor has
    touched, clicked or typed on it, so on a first visit the film plays
    muted with "Tap for sound" until that first touch. Like a reels app,
    the page always comes to rest on one film (CSS `scroll-snap-type: y
    mandatory`, only while the page is between the first film and the
    last, so scrolling back up to the heading, or on down past the last
    film, is never pulled back in). There is no `scroll-snap-stop: always`
    any more: on the owner's iPhone it made the films feel stuck (one film
    per swipe however hard), so a strong swipe may now pass several. A film
    left and come back to carries on where it was, instead of starting
    again from the top, which looked like loading again (the Supra opens in
    the dark):
    a quick flick or a drag past 14 % of the screen goes on to the next
    film (or back), a slow short drag stays. A swipe towards the films from
    just above or below lands on the first (or last) one, never one past it,
    and so does a long flick from further away: the page's snapping waits
    until it has landed, because it would otherwise take the flick's speed
    and go on to the second. The next film starts as the
    finger lifts, while the page is still moving. Each film has its own
    `<video>`; nothing is downloaded until the films come near, then the
    first film, then the one on screen and its two neighbours, so the next
    one starts without a black frame. The first touch unlocks every film at
    once (each is started and stopped silently, which iPhones need per
    video). On
    phones the film fills the whole screen, edge to edge, with its title over
    the picture.
    There are no numbers between the films, so one passes straight into the
    next. With reduced motion no film starts by itself.
  - **Scroll colour** (`scroll-light.ts`). As each film reaches the middle
    of the screen the page's light blends into the colours of the frame
    playing, read from the picture about four times a second, so the
    background changes with the film. Until a film plays, its set colour
    stands in (white for the Supra, red for the Mustang, green for the AMG).
    Between two films the light is a mix of both. The posters do the same
    with the colours of each print as they slide past. A poster's page takes
    its print's colour. The light changes over one second, and it fades out
    after the work.
  - **The film's light** (`ambient.ts`). While a film plays, its picture is
    drawn into a tiny canvas behind it, blown up, so it glows around the
    frame. The softening, edge fade and colour boost are computed on a few
    hundred pixels, 15 times a second (6 on phones: each time copies a frame
    back from the graphics chip, and on iPhone doing that many times a
    second for minutes can use up the page's memory, which reloads it),
    instead of a CSS blur: with the CSS
    blur, a playing film dropped the page to 30 frames a second (measured);
    now it holds 60. On its own page the page also takes the colour of
    what is on screen. Poster pages take the poster's colour.
  - **Morph.** A reel's picture grows into the film on its page, and a
    poster into its page's picture (React `<ViewTransition>` with a shared
    name). At the end of each project the next work waits in its own
    colour, with its picture, and grows into it.
  - Project pages show the scenes under the film (the stills, with their
    times) that jump to each moment.
  - Work shows the app as "In progress", without inventing any detail about it.
- **Third round of motion** (all off with reduced motion):
  - **The deaa logo** on the home page and the 404 page is flat and white
    (`logo.tsx`); the WebGL metal version was taken out (25 Dec 2026).
    There is no cursor ring or lens either: the mouse arrow stays as it is.
  - **Liquid page change.** The new page rises through two soft waves, as
    if poured over the old one, which sinks and blurs away (view transition
    masks in `globals.css`). Lite mode uses a simple fade.
  - **Cinema** (`cinema.ts`). The corner button on a reel opens its film
    to the whole screen: the page goes dark and the same video, still
    playing with its sound, grows out of its place. Under it are a bar to
    move through the film and the scenes with their times. Escape, the
    close button or a swipe down sends it back.
  - The path on About is a plain list of its five steps (the scrolling story
    that held the screen for each step is gone: it took 4.6 screens on a phone).
  - **One motion language.** Every transition uses one of three speeds
    (`--dur-fast` 0.3 s, `--dur-mid` 0.55 s, `--dur-slow` 1 s) and the
    same curves (`--ease`, `--ease-in-out`); the same values are in
    `src/lib/motion.ts` for the motion components.
  - **Press feedback** (`press.ts`). Buttons and links sink while held
    and spring back. On touch screens a ring of light opens where the
    finger lands.
  - **Interface sounds** (`sound.ts`). Off by default. The speaker button
    at the foot of the page turns them on, and the choice is
    remembered. You hear a soft click on a press, a breath of air on a page
    change, and a tick when a film changes. All of them are made in code
    with the Web Audio API: there are no sound files.
  - **Instant pages** (`instant.tsx`). Once the page is quiet, the four
    main pages are fetched in the background. Any link starts loading the
    moment a finger touches it or the mouse rests on it. Measured on an
    emulated phone with a slowed network, opening a page from the menu went
    from about 400 ms to 65–130 ms. Data Saver keeps only the touch and
    hover part.
  - **Performance budget** (`perf.ts`). Lite mode turns on when the device
    asks to save data, has 2 GB of memory or less, has 2 cores or less, or
    when frames take more than 28 ms (a median measured for 2.5 s after
    load). Lite mode drops blur glass, grain, and the film glow, and keeps everything else. The choice holds for
    the session. `localStorage["deaa-perf"] = "full"` turns lite mode off for
    testing.
    In-app browsers on iPhone (Instagram, Facebook, Snapchat, TikTok, Line)
    start in lite mode at once (the boot script reads the user agent): their
    web view has far less memory than Safari, and Instagram's closed the
    full page with "There was a problem loading this website".
- **Second address (Netlify).** Some networks in Jordan cut off
  `*.vercel.app` (Chrome: ERR_CONNECTION_RESET; Instagram on iPhone: "There
  was a problem loading this website"). `netlify.toml` at the repository root
  builds `deaa/` on Netlify too; there the site's own address comes from
  Netlify's `URL`. Vercel stays the main site; the form needs `RESEND_API_KEY`
  on Netlify as well, and visit counts stay on Vercel.
- **Second address (Cloudflare).** The same site also builds for Cloudflare
  Workers with OpenNext (`npm run cf:build`, `wrangler.jsonc`,
  `open-next.config.ts`, `cf-worker.mjs`), at `deaaalasad.<account>.workers.dev`,
  for networks that cut off `*.vercel.app`. Workers Builds runs
  `npx opennextjs-cloudflare build` then `npx opennextjs-cloudflare deploy`
  in `deaa/`. There: pages and share pictures made at build time are served
  as they are; images are the original files (no optimizer); share
  pictures fetch their poster from the main site; films answer byte ranges
  (`cf-worker.mjs`) so the scenes bar can jump; canonical links point at the
  Vercel address; no visit counts. The form needs `RESEND_API_KEY` both as a
  build variable (the contact page is made at build time and only shows the
  form when the key is there) and as a secret (sending).
- **Analytics.** `@vercel/analytics` counts visits without cookies and
  without storing who the visitor is. It is only added when the site runs on
  Vercel (`VERCEL=1`). Web Analytics is switched on in the Vercel project
  (the counts are in its Analytics tab); setting `ANALYTICS=off` there and
  redeploying takes the script out. Nothing is counted locally or in the
  preview.
- **Google Search Console.** The site is verified with Google's meta tag
  (`verification.google` in `src/lib/metadata.ts`), on every page. Keep it:
  removing it makes Google drop the verification.
- **SEO.** Its own title and description for every page in both languages
  (the descriptions are in `meta` in `src/i18n/*.ts` and keep to the facts
  on the site), canonical, `hreflang` (en, ar, x-default), schema.org
  `Person` on every page and `CreativeWork` on each project, `sitemap.xml`,
  `robots.txt`, web manifest, SVG / ICO / Apple icons.
- **Share pictures.** A link to a project shows that project's own picture
  in WhatsApp, Instagram, X and the rest: its poster, centred (so a square
  crop still shows it) on a dark ground lit in its colour, with the logo
  (`src/app/[lang]/work/[slug]/opengraph-image.tsx`, 1200 × 630 PNG, made
  at build time). No text in it: the apps print the page's title and
  summary under it, in the reader's language. The other pages share
  `public/og-image.jpg`. Links in these tags are absolute, so they need
  `NEXT_PUBLIC_SITE_URL` set to the real address.
- **Titles.** Page titles come in letter by letter (Arabic word by word:
  its letters join). On phones a title grows until its longest word fills
  the line, up to 104 px (`src/lib/fit.ts`), so "Selected work" stands as
  two big words.
- **The bar on phones.** It sits at the bottom with the four sections and
  the language in it (the theme and sounds are at the foot), drops away while
  the page scrolls and springs back as soon as it stops (it stays while a
  link glides the page or a key has put the focus in it;
  `src/lib/bar-hide.ts`). A soft fade of the page's colour runs behind it
  so text scrolling under it never fights with it.
- **A work's colour.** On a work's own page its colour (lightened on dark,
  deepened on light) marks the details: the dots, the labels, the step
  numbers, the line beside the summary, the focus ring.
- **Posters up close.** Above the posters a switch picks the sliding row or
  a big grid that simply scrolls (one per line on phones; kept for the
  visit). The magnifier on each print opens it full screen at its original
  resolution: pinch or the mouse wheel to zoom up to 5×, drag to look
  around, double-tap to zoom on a spot and back; Esc or ✕ closes it and the
  focus goes back (`src/lib/poster-view.ts`).
- **Contact on a phone.** The four ways to reach me as large buttons first,
  then the card, then the address to copy.
- **404.** The deaa logo between two outlined fours, with the ways back home
  and to the work.
- **Nothing widens the page.** `overflow-x: clip` on the page, and the
  film's glow is off on phones (it reached 47 px past the edge, and a phone
  then zooms the whole page out).
- **Security headers.** `nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`,
  `Permissions-Policy` and HSTS, in `next.config.ts`.

## Test results (local production build, 21 Dec 2026)

`npm run typecheck`, `npm run lint` and `npm run build` complete with no
errors.

`npm run test:e2e`: **82 of 82 passed**. Headless Chromium here draws in software (about 17 frames a second), so the tests pin the full site with `deaa-perf=full`. Covered:

- cinema mode (opens playing, scenes jump, Escape returns the film), motion tokens, press and touch feedback, interface sounds off by default and remembered, pages fetched ahead on a phone, the metal logo or its flat fallback, and lite mode;
- routing in both languages, remembered language, localized 404s, a title and
  canonical on every page, sitemap (all seven projects), icons, no vCard;
- no "Margot", "Quinn", "New York", "Twitter" or "FTC Studio" text on any page;
- every link on every page in both languages: the expected URLs only, safe
  `target="_blank"`, accessible names, internal links answering 200, LinkedIn
  and Telegram hidden;
- no Copy email button, no message form, no Save contact, Share or vCard link on any page;
- the bar (each link glides to its section of the one-page home and is lit,
  the section on screen is lit while scrolling, from a project page Work
  leads back to its section; visible keyboard focus), the phone bar (no menu
  button, the four sections and the language inside it and Home lit at the
  top, the theme and sounds at the foot, at 390 and 320 px in both
  languages) and the language switch (same page, RTL,
  remembered);
- the home composition measured at 1440 × 900 (panel 1120 px wide and 96 px
  from the top, glass values, portrait in front of and overlapping the middle
  of the title and centred, bar 700 × 58 px (with the logo) 14 px from the top, the first screen fits) and
  at 390 px (two panels 8 px apart, 8 px margins, portrait centred, bar 374 × 52 px
  8 px from the top, the first panel 12 px under it);
- the newest details: the background follows the mouse; the page stretches
  at the top and springs back; the
  lens over a print shows the print; the print glows; the path's rules draw
  as they come into view; dragging the card turns it in 3D and lands on the
  back, a press turns it back; on a phone a sideways swipe turns it and the
  next tap still works;
- the age counter (counts up, ends on 23, at once with reduced motion), the
  Amman clock (compared with the real time in Jordan), WhatsApp on the home page, the pointer light, depth and letter weight (and
  none of them on a touch screen), the gliding bar marker,
  ticker, grain, and no analytics script off Vercel;
- the newer details: the odometer rests on 2 and 3; the intro draws the
  deaa logo on the first visit and lifts away; the logo in the bar and on the
  icon; the theme toggle switches, is restored before the
  first paint and switches back; the cursor ring, its labels and the magnetic
  lean (and no ring on touch screens); scrambled text settles on the exact
  email; the business card shows only DEAA, the phrase and the number in
  front and only a placeholder QR on the back, and spins by mouse and keyboard; About and Work show
  the real details in both languages; Arabic headings load Reem Kufi; the
  DEAA® sign-off; the "deaa" secret on an Arabic keyboard layout; and, on a
  phone, the tap vibration, the tilt and the title rising on scroll;
- no film burn anywhere; the scroll colour (each film's colour at the
  middle, a blend between two films, the red poster as it slides past, gone
  after the work);
- Work: three reels (no Red Bull), one `<video>` each and only one playing; the
  one in the middle plays the full film with sound; with sound blocked until
  a first touch (simulated as browsers do), it plays muted with the hint and
  a click anywhere gives it sound; the next film starts with sound; a press
  or Enter pauses and plays; the sound button mutes and the choice holds;
  axe clean on the reels; off screen the film stops; on a phone the film
  fills the screen with its title over it and a tap gives sound; with
  reduced motion nothing starts by itself;
- the posters slide sideways while the page holds still (both directions in
  English and Arabic), and a print reached with Tab comes on screen; the
  mouse wheel glides, PageDown still scrolls above the films; among them a
  trackpad swipe (80 wheel events over 1.3 s), a wheel notch, ArrowDown,
  PageDown and PageUp each move exactly one film; on a phone (iPhone 13
  emulation, real touch events) a flick moves one film and the next plays
  at once with sound, a slow short drag stays, a flick down goes back, and
  past the last film the page scrolls on; a reel's
  picture morphs into its page's film (the `film-supra` view transition
  group runs); titles rise; the next work card leads to the right page;
- four posters open their pages, the brand note; every project page answers
  in both languages; the full film has controls and plays; the stills open
  in the lightbox;
- form validation in the browser and on the server, honeypot, timing trap,
  origin check, size cap;
- no horizontal overflow on any page at 1440, 1280, 1024, 810, 390, 375 and
  320 px in both languages; touch targets; reduced motion;
- axe-core WCAG 2.1 AA: zero violations on every page, both languages, both
  themes (dark and light), at 1440 and 390 px.

Screenshots were reviewed at 1440, 1280, 1024, 810, 390 and 375 px.

Lighthouse 12 (mobile on simulated slow 4G; Accessibility, Best Practices and
SEO are 100 on every page measured):

| Page | Mobile Performance | LCP | Desktop Performance |
| --- | --- | --- | --- |
| `/en` | 91 | 3.4 s | 99 |
| `/en/work` | 86 | 4.1 s | 98 |
| `/en/contact` | 90 | 3.6 s | |
| `/en/work/supra` | 87 | 3.8 s | |

Work was measured again with the reels. The `/en`, Contact and project rows
are from before them.

Reels on a phone (`node scripts/measure-reels.mjs`; iPhone 13 emulation in
Chromium, real touch events, not Safari): before this change a flick never
moved to the next film (the page snapped back to the same one); now each
flick lands exactly on the next or previous film, the new film is playing
30 to 62 ms after the finger lifts, and a slow 60 px drag stays put. A
playing film used to hold the page at 30 frames a second; now 60.

CLS is 0 (0.005 on Contact). Each reel shows its 540 px first frame (14 to
52 KB) until its film loads.

Page transitions were checked in Chromium (the `page-out` and `page-in`
animations run on navigation). Safari and Firefox support them in recent
versions; elsewhere pages simply change without the animation.

**Not yet tested:** a real phone scanning the printed QR code, a real Resend
delivery (both need the deployed domain and the Resend key), and Safari on a
real iPhone (glass blur, safe areas, the tilt permission prompt, and the
reels' sound after the first tap, and how a swipe between films feels
with Safari's own momentum: the tests use Chromium's iPhone emulation and
simulate the browser's sound rule), and
vibration on a real Android phone (the tests use a stand-in).

## What is still needed from you

1. **A hosting account and domain**: a Vercel account (free tier is fine) and,
   ideally, a custom domain. The QR code is generated only after that.
2. **Resend**: an API key, and a verified sending domain so that messages
   reach `deaa.alasad.nft@gmail.com`. Until then, email and WhatsApp work
   directly.
3. **Background image rights**: confirm the metallic background may be used,
   or send your own.
4. **Content**: a check of the project and About texts, and the year or tools
   of each piece if you want them shown.
   The LinkedIn and Telegram URLs too, when they exist.
5. **Optional extras**: a photo of your signature (it can be drawn on the
   page as an animation), and the app's name or a short description when you
   want it public. The site says only that it is in progress.

## The home page reflects the work

- A soft light stands behind the portrait and moves with the mouse, or with
  the phone's tilt, using the same `--px` / `--py` that already move the title
  and the portrait. It is behind the photograph, so the photograph itself is
  never changed. With reduced motion it does not ease.

## Figures in their own scenes (Work page)

- The Porsche opens the Work page as the featured piece (`featured` in
  `projects.ts`), whole and with its own brand note. On phones the box is as
  tall as the picture, so the car sits above the words. Light plays on it
  (`glints` in `projects.ts`, drawn by `featured.tsx` as an SVG cropped like the
  picture): its two headlamps breathe and a sheen runs across the car's shape
  (`rwb/car-mask.webp`) now and then. Nothing in the picture itself changes.
- The other seven prints have a `cutout` (`cutout.webp` beside each
  `poster.jpg`; the originals are untouched), each standing in a scene of its
  own (`stages.tsx`, behaviour in `src/lib/stages.ts`, shared with the preview).
- Background removal: rembg with BiRefNet dynamic (high resolution; hair
  strand by strand), the colour of the old background taken out of the edges
  (pymatting), and every edge where the picture cut the figure faded out.
  - 魔鬼妓女: the red wall's tint also taken out of the thin hair at the edge.
  - The Cage: the arm that runs out of the picture melts away to that corner.
  - 蒙面的: the three characters were painted out of a copy of the picture
    (flat black strokes, kept clear of the glossy spikes), the figure cut again
    from that copy, and any outline left beside where the strokes were removed;
    the hat and every spike are whole.
  - ZOO: the head, chains, spheres and the jackal-headed statue (which stands
    past the frame) whole, over the wall, floor and rings inside the frame in a
    long soft fade.
- Each scene: light from above in the work's colour that leans as the phone
  tilts (iPhone asks once, on the first tap on a scene) or follows the mouse; a
  name in Chinese characters large behind (works with Latin names have none);
  the figure lagging a little behind the page as it passes, its name further
  (depth); labels for what is visible that draw themselves (the dot, the line,
  then the tag; `marks` in `projects.ts`; a label that would run off the screen
  flips or slides back in); one short line (`line`), the full summary on the
  work's own page; the page lit in that colour as the scene reaches the middle;
  "See the whole piece" opening the original in the zoom (pinch, Esc). Into a
  work's page the figure carries over into its picture there (view transition).
  With reduced motion nothing moves and everything shows at once.
- The framed row (`poster-grid.tsx`) stays for any print added without a
  cutout; with none, it is not shown.
