# UNYDE — Product Decision Record (PDR)

**Version:** 1.0 (approved)
**Date:** 2026-12-18
**Status:** ✅ Approved by the founder on 2026-12-18 ("نعم موافق، ضعهم تحت كلية الأعمال وابدأ البناء"). Both specializations are placed under the Faculty of Business (Q-A resolved). Build results are in [BUILD_REPORT.md](BUILD_REPORT.md).

> **Brand:** The official name is **UNYDE**. It is always written in English, in every interface language, and is never translated or renamed.
> **Tagline (EN):** "Your University. Your Courses. Your AI."
> **Tagline (AR):** «جامعتك. موادك. ذكاؤك.»

---

## ملخص بالعربية (Arabic summary)

- **الجامعة:** الجامعة الهاشمية. **الكلية:** كلية الأعمال. **التخصصان:** إدارة الفنادق وإدارة الأعمال، 10 مواد لكل تخصص كبداية.
- **التسجيل:** مفتوح للجميع. يدخل الطالب بـ **الرقم الجامعي + كلمة المرور**.
- **البيانات الأكاديمية:** تجريبية، وعليها علامة واضحة "تجريبي – غير رسمي"، إلى أن يستبدلها المشرف ببيانات رسمية.
- **المواد المنجزة:** يحددها الطالب ويرفع كشف علامات، ثم يتحقق منه المشرف.
- **التصميم:** فخم وبسيط وأكاديمي. الوضع الفاتح افتراضي، والوضع الداكن متوفر، مع حركات خفيفة وشعار أصلي.
- **الذكاء الاصطناعي:** يعتمد على Claude، ويجيب من الملفات المعتمدة أولاً. يوجد خيار شرح عام عليه علامة واضحة. يرد بلغة السؤال. فيه تلخيص وشرح خطوة بخطوة وأسئلة تدريبية. الحد 50 رسالة يومياً قابلة للتعديل.
- **الأستاذ:** إيميل جامعي + موافقة المشرف. كل ملف يحتاج موافقة. يرى إحصائيات مجمّعة فقط.
- **الإطلاق:** مجاني، مع تجهيز للاشتراكات لاحقاً. إشعارات داخل التطبيق وخارجه وبالإيميل. صفحة تعريفية. بدون دومين حالياً.
- **التقنية:** بناء محلي بالكامل بدون Supabase (التفاصيل في القسم 7).

---

## 1. Confirmed requirements (founder answers)

| # | Topic | Decision |
|---|---|---|
| 1 | University | **Hashemite University** (الجامعة الهاشمية) |
| 2 | Faculty | **Faculty of Business** (كلية الأعمال). Q-A resolved: the founder confirmed both specializations go under it. |
| 3 | Specializations | **Hotel Management** (إدارة الفنادق) and **Business Administration** (إدارة الأعمال) |
| 4 | Access | **Open public registration** |
| 5 | Multi-university schema | Yes. The schema supports many universities; V1 shows one. |
| 6 | Student login | **University ID number + password.** No university-email restriction. |
| 7 | Design personality | Premium + minimal + academic |
| 8 | Default theme | Light |
| 9 | Dark mode | Available |
| 10 | Palette | Proposed palette adopted; refine later |
| 11 | Priority screens | All screens get equal polish |
| 12 | Logo | Claude designs an original wordmark and icon |
| 13 | Motion | Subtle transitions; respects `prefers-reduced-motion` |
| 14 | Reference images | None provided |
| 15 | Academic data | **Demo data**, clearly labeled as unofficial |
| 16 | Courses per specialization | 10 to start |
| 17 | Recommended semesters | Yes, when available (they are demo values in V1) |
| 18 | Credit hours | Shown, with credit-hour progress |
| 19 | Completed courses | **(c) Student marks courses and uploads a transcript; an admin verifies** |
| 20 | Prerequisite engine | Supports AND, OR groups ("any N of") and co-requisites |
| 21 | University/faculty requirements | Answer was "متطلبات". Interpreted as *include them*. See open question Q-B. |
| 22 | AI grounding | **(b) Approved files first, plus an opt-in "General explanation, not from course files" mode, clearly labeled** |
| 23 | AI answer language | **(b) Same language as the question**, overridable in settings; technical terms kept in English |
| 24 | Arabic questions about English files | Yes |
| 25 | Summaries, step-by-step, practice generation | Yes, all grounded in approved files |
| 26 | File formats | PDF, PPTX, DOCX, TXT now; OCR in a later update |
| 27 | LLM provider | **Anthropic Claude** |
| 28 | AI quota | 50 messages per student per day, admin-adjustable |
| 29 | Professor verification | **University email + admin approval** |
| 30 | Course claims | Always need admin approval |
| 31 | Professor files | Need admin approval in V1 |
| 32 | Professor analytics | All proposed aggregates, shown only when ≥ 5 students contribute |
| 33 | Pricing | V1 is free |
| 34 | Subscriptions | Planned. The schema is ready for them; no payments in V1. |
| 35 | Notifications | **In-app + push (outside the app, via PWA web push) + email** |
| 36 | Landing page | Yes, bilingual |
| 37 | Hosting | Recommended option (Vercel for the web app; managed Postgres at deploy time) |
| 38 | Domain | None yet; deploy on the default provider URL |
| 39 | First admin | The founder's email (supplied privately at setup, never committed) |
| 40 | Supabase | **None. Build fully local.** |
| 41 | Stack | Approved (with the Supabase substitution in §7) |
| 42 | Real course files | The founder **has** files. They have not been uploaded yet; see Q-C. |

## 2. Visual direction

- **Personality:** premium, minimal, academic. Generous whitespace, restrained color, strong typographic hierarchy, no heavy gradients.
- **Fonts:** IBM Plex Sans Arabic for Arabic, Inter for English, loaded locally.
- **Colors:**

  | Token | Value |
  |---|---|
  | navy | `#101B36` |
  | deep navy | `#0B1224` |
  | primary (indigo) | `#5546E8` |
  | accent (violet) | `#8174F2` |
  | background | `#F7F8FC` |
  | surface | `#FFFFFF` |
  | text | `#172033` |
  | muted text | `#667085` |
  | success | `#159B70` |
  | warning | `#D99A25` |
  | danger | `#D94B59` |

  The dark theme gets its own token set. All text pairs will be checked against WCAG AA contrast.
- **Logo:** an original "UNYDE" wordmark with a simple geometric icon for the PWA, built as SVG.
- **Reference analysis:** no references were supplied, so the direction above is proposed by Claude and needs founder approval.

## 3. Academic scope

- One university, one faculty, two specializations, 10 courses each, plus a small shared set of university and faculty requirements (pending Q-B).
- **All V1 academic data is demo data.**
  - Course codes use a `DEMO-` prefix so they can't be mistaken for official HU codes.
  - Every plan screen shows a visible "Demo – not official" badge.
  - Admins can replace demo data with verified records; doing so removes the badge for those records.
- Course states: Completed / Available / Locked, computed from the prerequisite graph.
- Progress shows completed and remaining courses and credit hours. There is **no graduation estimate**, because official rules are unavailable.

## 4. User roles

- **Student:** open sign-up with university ID and password. Provides an email for account recovery and notifications (see risk R1).
- **Professor:** signs up with a university email, requests course ownership, and an admin approves.
- **Admin:** the first account is seeded from an environment variable. Admins manage users, academic data, moderation, claims, reports, copyright requests and audit logs.
- Every permission is enforced on the server and in database queries; the browser is never trusted for roles.

## 5. Language behavior

- The interface is fully bilingual. Arabic is RTL, English is LTR, and all text lives in `/locales/ar` and `/locales/en`.
- The student chooses the language during onboarding. It is saved to the profile, can be changed in Settings, and defaults to the device language.
- AI answers use the language of the question, with a settings override.
- Course titles are stored in both Arabic and English. Original technical terms are kept.

## 6. Transcript verification (from answer 19)

1. The student marks completed courses and uploads a transcript (PDF or image).
2. The file goes to a **private** store and is visible only to the student and admins.
3. Course status is "self-reported, pending verification" until an admin verifies or rejects it.
4. **Retention:** after the decision, the transcript file is deleted and only the verification result is kept. This minimizes sensitive data; the founder can change it.

## 7. Technical decisions

The founder has no Supabase project and asked for a fully local build. This changes the stack from the spec, and the reasons are documented here as the spec requires.

| Layer | Decision | Reason |
|---|---|---|
| App | Next.js (App Router) + TypeScript + Tailwind + shadcn/ui + Lucide | As specified |
| Database | **PostgreSQL 16**, already installed locally, accessed through Drizzle ORM with migrations | Portable to any managed Postgres (Neon, Supabase, RDS) at deploy time |
| Auth | **Better Auth**, a maintained open-source library, with its username plugin for university-ID login, plus email verification and password reset | Supabase Auth needs a Supabase project. Better Auth runs locally on our own Postgres and natively supports username login. No hand-rolled crypto. |
| Authorization | Server-side role checks on every route and action, plus query-level scoping; Postgres row-level security on sensitive tables where practical | Replaces Supabase RLS policies |
| File storage | Private storage behind a storage interface: local disk in development, S3-compatible in production. Downloads only through short-lived signed URLs from the server. | No public bucket |
| Vector search | pgvector if it can be installed here; otherwise in-database or in-app cosine search behind the same interface | pgvector is not installed in this container; checked in Phase 1 |
| LLM | Anthropic Claude through a provider interface | Founder choice |
| Embeddings | A **multilingual** embedding model (Arabic↔English cross-lingual retrieval). Default is a local open model, so no key is needed; an API provider such as Voyage AI is optional. | Anthropic offers no embeddings API. A local model keeps cost at zero. |
| Email | Provider interface (Resend or SMTP). Development writes emails to a local outbox log, labeled as not sent. | No email account yet |
| Push | PWA web push (VAPID) | Note: on iPhone, push works only after the user installs the PWA to the Home Screen |
| Hosting | Vercel + managed Postgres + S3-compatible storage at deploy time | Founder chose the recommended option |

**Demo mode:**
- With no `ANTHROPIC_API_KEY` set, the AI runs in a visibly labeled **demo mode**. It only shows the retrieved passages and their citations, and never generates fake answers.
- Without an email provider, emails are logged to the local outbox, not sent.

## 8. Open questions (need the founder)

- **Q-A — Faculty placement.** At the Hashemite University, Hotel Management may sit in a different faculty than Business Administration (possibly a tourism faculty). I will not guess. Since V1 data is demo data, both will sit under "Faculty of Business" **unless the founder corrects this.** The schema allows specializations in different faculties. **Resolved:** the founder approved placing both under the Faculty of Business.
- **Q-B — Answer 21 ("متطلبات").** Did you mean *include* the university and faculty general requirements in V1? Current interpretation: yes, with a small demo set.
- **Q-C — Real course files (answer 42).** Please upload them, and confirm you have the right to share them. Until then, RAG is tested on original demo lectures that Claude writes and labels as demo.
- **Q-D — Anthropic API key.** Do you already have one? It is not needed to start; the app runs in labeled demo mode until it is added to `.env.local`. Never paste it in chat.

## 9. Assumptions

- Students provide an email in addition to their university ID, for password reset and email notifications.
- A university ID must be unique, and its format is validated with a configurable pattern.
- Push notifications cover approvals, replies to reports, and new materials in enrolled courses.

## 10. Risks

- **R1 — Identity spoofing.** Registration is open and login uses only the university ID, so anyone could register with someone else's ID.
  - Mitigations: unique IDs; the admin's transcript verification acts as identity confirmation; a "this ID is mine" dispute flow; unverified accounts are labeled.
  - **Residual risk is accepted for V1** unless the founder prefers a university-email check.
- **R2 — Transcripts are sensitive.** Mitigated by private storage, admin-only access and deletion after review.
- **R3 — Copyright.** Uploads require a rights declaration, moderation, and a takedown flow.
- **R4 — AI cost.** Mitigated by per-user quotas, token tracking and caching.
- **R5 — Local-only infrastructure.** Production needs managed Postgres, object storage, an email provider and push keys; all are documented in `DEPLOYMENT.md`.
- **R6 — Embedding model download.** The local model must be downloaded once. If the network blocks it, an API embedding provider is the fallback.

## 11. V1 boundaries

**In scope:**
- Everything in spec pages 3–14 for the scope above.
- The landing page.
- PWA install and push.
- Light and dark themes.
- Arabic and English.

**Out of scope for V1:**
- OCR for scanned documents.
- Payments and subscriptions (schema hooks only).
- Native mobile apps.
- Official academic data (demo only).
- Graduation estimates.
- Multiple universities in the interface.
