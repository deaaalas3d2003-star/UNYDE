# DEAA® — Digital Identity

Creative Mind. Digital Vision. Endless Possibilities.

The personal website and digital business card of DEAA, in English and Arabic.
It is built to be opened from a QR code on a printed card: the brand, the
introduction and four one-tap contact actions are on the first screen of a
phone, with no splash screen, popup or sign-up.

This app lives in `deaa/` and is independent of the UNYDE platform in the
repository root (its own `package.json`, config and build).

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js 16.5 (App Router, Turbopack), React 19.3, TypeScript |
| Styling | One hand-written design system: `src/app/globals.css` (CSS variables, logical properties for RTL) |
| Motion | `motion` (Framer Motion) with `LazyMotion`, plus CSS keyframes for the first paint |
| Fonts | Inter variable with optical sizes (Inter Display at large sizes), IBM Plex Sans Arabic; self-hosted with `next/font/local` |
| Icons | Official brand marks from Simple Icons (CC0), inlined as SVG |
| Images | `next/image` (AVIF / WebP, responsive sizes, lazy below the fold) |
| Contact delivery | Resend HTTP API (no SDK) |
| QR | `qrcode`, verified by decoding with `jsqr` |

## Where to change things

| What | File |
| --- | --- |
| Email, WhatsApp, social links, portrait | `src/config/site.ts` (a link set to `null` is hidden everywhere) |
| All interface text, English | `src/i18n/en.ts` |
| All interface text, Arabic | `src/i18n/ar.ts` (the type checker refuses a missing key) |
| Portfolio projects | `src/content/projects.ts` |
| Gallery images | `src/content/gallery.ts` |
| Personal journey (education, certifications, …) | `src/content/journey.ts` |
| Colours, type scale, spacing | top of `src/app/globals.css` |

**LinkedIn and Telegram** are already defined with `url: null`. Paste the real
URL and the link appears in the hero, the connect card, the menu and the footer.

### Adding a project

1. Put the images in `public/images/work/<slug>/`.
2. Add an object to `projects` in `src/content/projects.ts`: title, category,
   year, summary, description, cover, gallery, details, process (each text in
   `en` and `ar`). Set `conceptual: true` for concept work; it is then
   labelled "Conceptual work".
3. Rebuild. The project appears in the grid, gets `/en/work/<slug>` and
   `/ar/work/<slug>`, joins the sitemap, and is linked to its neighbours.
   Category filters appear once two or more categories have work.

Until there is real work, the portfolio shows an honest "being curated" state
and the list of disciplines. No placeholder projects are shown. The gallery
and journey sections stay hidden until they have entries.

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
Open Graph image from the wordmark, the fonts and the portrait.

## Environment variables

Copy `.env.example` to `.env.local` (locally) or set them in the hosting
dashboard.

| Variable | Needed for | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | canonical URLs, Open Graph, sitemap, vCard | e.g. `https://deaa.com`. On Vercel it can stay empty: the production domain is detected from `VERCEL_PROJECT_PRODUCTION_URL`. |
| `RESEND_API_KEY` | the contact form | Without it the form is shown disabled with a clear notice, and visitors are sent to email and WhatsApp. It never pretends to send. |
| `CONTACT_TO_EMAIL` | the contact form | Defaults to `deaa.alasad.nft@gmail.com`. |
| `CONTACT_FROM_EMAIL` | the contact form | A sender on a domain verified in Resend, e.g. `DEAA Website <hello@your-domain.com>`. With the default `onboarding@resend.dev`, Resend only delivers to the email that owns the Resend account. |

The form checks input in the browser and again on the server (same rules,
`src/lib/contact.ts`). Spam protection: a hidden honeypot field, a minimum
fill time, a same-origin check, a 20 KB body cap and a per-IP limit of 5
messages per 10 minutes. On serverless hosting that limit is kept per
instance; for a hard limit, add a shared store such as Upstash Redis.

**Rebuild after setting `RESEND_API_KEY`**: the page is static, so whether the
form is enabled is decided at build time.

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

Only after the production URL is live:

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

- **Routing.** `/en` and `/ar` are static pages. `src/proxy.ts` rewrites
  locale-less paths (the QR target `/`) to the visitor's language without a
  redirect hop: saved choice first, then `Accept-Language`, then English.
- **Motion.** Entrance animations (tile reveal of the portrait, wordmark
  letters rising, staggered hero text) are CSS, so they start at first paint
  without waiting for JavaScript. Scroll reveals, parallax, the word-by-word
  reading effect, the nav indicator, the menu and the lightbox use Motion.
  Magnetic buttons only react to a mouse. `prefers-reduced-motion` turns
  movement off.
- **Digital business card.** Hero quick actions (Instagram, WhatsApp,
  Snapchat, Email), a mobile dock that keeps Connect one tap away once the
  hero has scrolled past, and a connect section with Copy email (with
  confirmation), Save contact (`/deaa.vcf`) and Share (native share sheet or
  copied link).
- **SEO.** Title, description, canonical, `hreflang` (en, ar, x-default), Open
  Graph and Twitter image (`public/og-image.jpg`), schema.org `Person`,
  `sitemap.xml`, `robots.txt`, web manifest, SVG / ICO / Apple icons.
- **Security headers.** `nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`,
  `Permissions-Policy` and HSTS, in `next.config.ts`.

## Test results (local production build, 19 Dec 2026)

`npm run typecheck`, `npm run lint` and `npm run build` complete with no
errors.

`npm run test:e2e`: **26 of 26 passed**. Covered: English and Arabic routing,
remembered language, localized 404s, metadata, sitemap, robots, manifest,
icons, vCard, every social link (correct URL, `target="_blank"` with
`noopener`, accessible name, LinkedIn and Telegram hidden), Copy email
(clipboard read back), Save contact download, desktop nav and its indicator,
mobile menu (scroll lock, focus trap, Escape, link tap), language switch,
back to top, mobile dock, form validation in the browser and on the server,
honeypot, timing trap, origin check, size cap, no horizontal overflow at 11
widths from 320 to 1920 px in both languages, 44 px touch targets, reduced
motion, and axe-core WCAG 2.1 AA with zero violations in both languages.

Also verified with temporary fixtures that were then removed:

- the project grid and filters, project pages with previous and next links,
  the gallery lightbox (keyboard, swipe direction in RTL, Escape);
- a contact submission in English and Arabic, from the browser through to a
  mock of the Resend API, with the right recipient, `reply_to` and escaped
  content.

The WhatsApp, Instagram and Snapchat URLs answered HTTP 200.

Lighthouse 12 (simulated mobile, slow 4G), English page: Performance 93,
Accessibility 100, Best Practices 100, SEO 100. Layout shift 0, total
blocking time 50 ms. The Arabic page scores Performance 83 to 88, because it
also loads the Arabic font files.

**Not yet tested:** a real phone scanning the printed QR code, and a real
Resend delivery. Both need the deployed domain and the Resend key.

## What is still needed from you

1. **A hosting account and domain**: a Vercel account (free tier is fine) and,
   ideally, a custom domain. The QR code is generated only after that.
2. **Resend**: an API key, and a verified sending domain so that messages
   reach `deaa.alasad.nft@gmail.com`. Until then, email and WhatsApp work
   directly.
3. **Content**: real portfolio projects, gallery images, and any journey
   entries you want shown (education, certifications, milestones). The
   LinkedIn and Telegram URLs too, when they exist.
