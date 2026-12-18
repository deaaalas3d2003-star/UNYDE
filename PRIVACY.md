# UNYDE privacy

This describes how the software handles personal data. The user-facing privacy policy is at `/privacy`. Both it and `/terms` are **drafts that must be reviewed by a qualified lawyer** before launch, against Jordanian law and the university's policies.

## Data inventory

| Data | Who provides it | Who can see it | Kept until |
| --- | --- | --- | --- |
| Name, email, university ID, password hash | User at sign-up | The user; admins (password never visible) | Account deletion |
| University, faculty, specialization, year, completed courses | Student | The student; admins | Account deletion |
| Transcript file | Student (optional) | **Admins only** | **Deleted as soon as it is reviewed** (approved or rejected) |
| Uploaded files | Students, professors | Uploader; admins; after approval, students of that course (unless private) | Deleted by the uploader (before approval), by moderation, or at account deletion |
| AI chat messages | Student | **Only that student.** Admins see a message only if it is reported | Account deletion |
| Practice attempts | Student | Only that student (professors see anonymous aggregates) | Account deletion |
| AI usage (counts, tokens, cost) | System | Admins | Kept for cost records; the link to the user is removed at account deletion |
| Learning analytics | System | Professors and admins, **aggregated only** (minimum 5 students per figure) | Kept; pseudonymous |
| Reports, copyright requests | Reporter | Admins | Kept for moderation history |
| Audit log | System | Admins | Kept for security |
| Notifications, push subscriptions, email outbox | System | The user (notifications); admins (outbox metadata) | Account deletion (outbox entries remain as delivery records) |

## Professors never see private student data

- Professor insights come from `analytics_events`, which stores an **HMAC pseudonym** (`actor_hash`) instead of a user id, and **topic labels instead of question text**.
- Every figure needs at least `MIN_COHORT = 5` distinct students; smaller groups are suppressed (tested in `tests/integration/analytics.test.ts`).
- Professors cannot open students' chats, attempts, profiles or uploads beyond what any approved, shared course file shows.

## AI and third parties

- **Embeddings run locally.** Course text is not sent to a third party for indexing.
- When the live AI is enabled, the question, the thread's recent messages and the retrieved course excerpts are sent to **Anthropic** to generate the answer. No name, email or university ID is included. Disclose this in the privacy policy, and check that the Anthropic account's data-retention terms suit the university.
- Email (if SMTP is configured) goes through the chosen SMTP provider. Web push goes through the browser vendor's push service, with only the notification title and text.

## User rights in the product

- **Access and correction**: profile, academic record and preferences are editable in the app.
- **Deletion**: *Settings → Delete my account* records a request, which the user can cancel. An admin completes it. That deletes the account, profiles, academic records, chats, attempts, notifications, private questions and **all files the user uploaded** (including shared ones), plus any transcript still stored.
- **Notification choices**: email and push can each be turned off.

## Demo data

The seed contains no real people. Demo accounts use `.local` addresses that cannot receive mail. Demo academic data is labeled "Demo" everywhere.

## Operator responsibilities

- Restrict database and storage backups to the same access level as production, and encrypt them.
- Keep the admin team small. Admins can see transcripts and moderation queues.
- Delete old `email_outbox` rows if they are not needed. Without SMTP they contain password-reset links, which expire, but they are still sensitive. The admin outbox screen deliberately never shows bodies.
