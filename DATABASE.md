# UNYDE database

PostgreSQL 16 with the `vector` (pgvector) and `pg_trgm` extensions. The schema lives in `src/db/schema.ts` (Drizzle ORM, snake_case columns), and migrations are in `drizzle/`.

```bash
npm run db:migrate   # apply migrations
npm run db:seed      # university structure, demo data, first admin
npm run db:reset     # drop everything owned by the app role, then migrate + seed (refuses in production)
npx drizzle-kit generate   # after changing schema.ts, create a new migration
```

## Tables

### Identity and access
| Table | Purpose |
| --- | --- |
| `user` | Account: name, email, `username` (student university ID), `role` (student / professor / admin), `status` (active / suspended), `locale`, `onboarding_completed`, `subscription_tier` (always `free` in V1), `is_demo_account`, `deletion_requested_at` |
| `session`, `account`, `verification`, `rate_limit` | Better Auth tables. Passwords are hashed (scrypt) in `account`. Sessions are stored server-side. |
| `student_profiles` | University, faculty, specialization, plan, academic year, verification status, preferences (AI language, theme, notification channels) |
| `professor_profiles` | Title, department, university, `verification_status` (pending / verified / rejected) |

### Academic structure
| Table | Purpose |
| --- | --- |
| `universities` → `faculties` → `specializations` → `academic_plans` | Organizational hierarchy with `name_ar`, `name_en` and `is_demo`; plans also have a `source_note` |
| `courses` | Code, bilingual name and description, credit hours, category (university / faculty / major), level, `is_demo`. Switching a course to verified requires a source note, which is stored with the change in `audit_logs` |
| `plan_courses` | Courses in a plan: requirement type (compulsory / elective), recommended year and semester |
| `prerequisite_groups` + `prerequisite_items` | Each group belongs to a course and has a kind (prerequisite / corequisite) and `min_required`. A course with several groups requires all of them (AND); a group with `min_required < n` means "any N of" (OR) |
| `student_courses` | A student's completed or in-progress courses, with `source` (self_reported / verified) |
| `transcript_submissions` | Transcript uploads for verification. `storage_key` is set to NULL and the file is deleted after review |
| `course_claims` | A professor's claim to teach a course, with evidence, status and reviewer |

### Content and AI
| Table | Purpose |
| --- | --- |
| `materials` | Uploaded files: course, uploader, kind (lecture, slides, notes, summary, past exam, ...), chapter, `visibility` (shared / private), `status` (pending / approved / rejected / removed), extraction and scan status, `sha256`, `rights_declaration`, reviewer, `is_demo` |
| `material_pages` | Extracted text per page, slide or section, which is what gets cited |
| `document_chunks` | Retrieval chunks with a `vector(384)` embedding (HNSW cosine index), a GIN full-text index, `course_id` and `page_number`. A chunk never spans two pages |
| `chat_threads`, `chat_messages` | Per-user, per-course conversations. Assistant messages store `citations` (JSON built only from retrieved chunks), `outcome` (answered / not_found / general / demo / error) and `mode` |
| `ai_usage` | Every AI request: user, feature, model, tokens, estimated cost (micro-USD), `counts_toward_quota` |
| `practice_questions`, `practice_attempts` | Questions (MCQ / true-false / short) with source, citation, status and `owner_id` (NULL = shared; set = private AI-generated). Attempts per user |

### Moderation, privacy and operations
| Table | Purpose |
| --- | --- |
| `content_reports` | Reports on materials, chat messages, questions or users |
| `copyright_requests` | Public copyright and takedown requests |
| `moderation_actions` | History of moderation decisions |
| `audit_logs` | Security-relevant actions (actor, action, target, metadata) |
| `analytics_events` | **Pseudonymous** learning events (`actor_hash` = HMAC of the user id; no user id and no question text) used for professor insights |
| `notifications`, `push_subscriptions`, `email_outbox` | In-app notifications, web-push endpoints, every email produced (`logged` when SMTP is not configured) |
| `platform_settings` | Admin-editable settings (for example `ai_daily_limit`) |

## Data rules enforced in code

- **Retrieval boundary**: `retrieve()` joins `document_chunks` to `materials` and filters `status = 'approved' AND visibility = 'shared' AND extraction_status = 'ready' AND course_id = :course`. Chunks of any other material are never returned, even if they exist in the index (tested in `tests/integration/rag.test.ts`).
- **Indexing**: only approved and shared materials are indexed. Rejecting or removing a material deletes its chunks.
- **Demo labeling**: every seeded row has `is_demo = true` and is labeled in the UI. Marking a course as verified requires a source note, recorded in the audit log.
- **Prerequisite cycles** are rejected when an admin adds a group (`findPrerequisiteCycle`).
- **Analytics** queries apply `MIN_COHORT = 5` distinct students per figure and suppress smaller rows.
- **Deletion**: an admin completes a user's deletion request. That deletes every file the user uploaded (including shared ones) and any remaining transcript, then the account itself, which cascades to profiles, academic records, chats, attempts, notifications and private questions. Pseudonymous analytics events remain; they hold no user id.

## Backups

Use `pg_dump` for the database and back up `STORAGE_DIR` (uploaded files) together; see DEPLOYMENT.md.
