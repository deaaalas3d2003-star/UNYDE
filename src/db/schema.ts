/**
 * UNYDE database schema (PostgreSQL + pgvector), managed with Drizzle.
 * See DATABASE.md for the entity diagram and access rules.
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const EMBEDDING_DIMENSIONS = 384;

const vector = customType<{ data: number[]; driverData: string }>({
  dataType() {
    return `vector(${EMBEDDING_DIMENSIONS})`;
  },
  toDriver(value) {
    return `[${value.join(",")}]`;
  },
  fromDriver(value) {
    return value.slice(1, -1).split(",").map(Number);
  },
});

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

// ─── Enums ──────────────────────────────────────────────────────────────────
export const roleEnum = pgEnum("user_role", ["student", "professor", "admin"]);
export const localeEnum = pgEnum("locale", ["ar", "en"]);
export const accountStatusEnum = pgEnum("account_status", ["active", "suspended"]);
export const reviewStatusEnum = pgEnum("review_status", ["pending", "approved", "rejected"]);
export const verificationStatusEnum = pgEnum("verification_status", [
  "unverified",
  "pending",
  "verified",
  "rejected",
]);
export const contentStatusEnum = pgEnum("content_status", [
  "pending",
  "approved",
  "rejected",
  "removed",
]);
export const courseCategoryEnum = pgEnum("course_category", ["university", "faculty", "major"]);
export const requirementTypeEnum = pgEnum("requirement_type", ["compulsory", "elective"]);
export const prereqKindEnum = pgEnum("prereq_kind", ["prerequisite", "corequisite"]);
export const studentCourseStatusEnum = pgEnum("student_course_status", ["completed", "in_progress"]);
export const recordSourceEnum = pgEnum("record_source", ["self_reported", "verified"]);
export const materialKindEnum = pgEnum("material_kind", [
  "lecture",
  "slides",
  "notes",
  "past_exam",
  "practice",
  "other",
]);
export const visibilityEnum = pgEnum("visibility", ["shared", "private"]);
export const extractionStatusEnum = pgEnum("extraction_status", [
  "pending",
  "ready",
  "failed",
]);
export const scanStatusEnum = pgEnum("scan_status", ["not_scanned", "clean", "infected", "error"]);
export const questionTypeEnum = pgEnum("question_type", ["mcq", "true_false", "short"]);
export const difficultyEnum = pgEnum("difficulty", ["easy", "medium", "hard"]);
export const questionSourceEnum = pgEnum("question_source", [
  "past_exam",
  "professor",
  "ai_generated",
  "demo",
]);
export const reportReasonEnum = pgEnum("report_reason", [
  "incorrect",
  "inappropriate",
  "copyright",
  "wrong_course",
  "misleading",
  "identity",
  "other",
]);
export const reportStatusEnum = pgEnum("report_status", ["open", "resolved", "dismissed"]);
export const chatModeEnum = pgEnum("chat_mode", ["grounded", "general"]);
export const aiLangPrefEnum = pgEnum("ai_language_pref", ["auto", "ar", "en"]);
export const themePrefEnum = pgEnum("theme_pref", ["system", "light", "dark"]);

// ─── Auth (Better Auth core tables + UNYDE fields) ─────────────────────────
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  username: text("username").unique(),
  displayUsername: text("display_username"),
  role: roleEnum("role").notNull().default("student"),
  locale: localeEnum("locale"),
  status: accountStatusEnum("status").notNull().default("active"),
  onboardingCompleted: boolean("onboarding_completed").notNull().default(false),
  /** Future subscriptions hook. V1 is free for everyone. */
  subscriptionTier: text("subscription_tier").notNull().default("free"),
  isDemoAccount: boolean("is_demo_account").notNull().default(false),
  deletionRequestedAt: timestamp("deletion_requested_at", { withTimezone: true }),
  /** Better Auth two-factor plugin (TOTP authenticator app). */
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** TOTP secrets and hashed backup codes (Better Auth two-factor plugin). Never returned to clients. */
export const twoFactor = pgTable(
  "two_factor",
  {
    id: text("id").primaryKey(),
    secret: text("secret").notNull(),
    backupCodes: text("backup_codes").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    verified: boolean("verified").default(true),
    failedVerificationCount: integer("failed_verification_count").default(0),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
  },
  (t) => [index("two_factor_user_idx").on(t.userId), index("two_factor_secret_idx").on(t.secret)],
);

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: integer("last_request").notNull(),
});

// ─── Academic structure ────────────────────────────────────────────────────
export const universities = pgTable("universities", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  isDemo: boolean("is_demo").notNull().default(true),
  createdAt: createdAt(),
});

export const faculties = pgTable(
  "faculties",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    universityId: uuid("university_id")
      .notNull()
      .references(() => universities.id, { onDelete: "restrict" }),
    slug: text("slug").notNull(),
    nameAr: text("name_ar").notNull(),
    nameEn: text("name_en").notNull(),
    isDemo: boolean("is_demo").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("faculties_uni_slug_uq").on(t.universityId, t.slug)],
);

export const specializations = pgTable(
  "specializations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    facultyId: uuid("faculty_id")
      .notNull()
      .references(() => faculties.id, { onDelete: "restrict" }),
    slug: text("slug").notNull(),
    nameAr: text("name_ar").notNull(),
    nameEn: text("name_en").notNull(),
    isDemo: boolean("is_demo").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("spec_fac_slug_uq").on(t.facultyId, t.slug)],
);

export const academicPlans = pgTable("academic_plans", {
  id: uuid("id").primaryKey().defaultRandom(),
  specializationId: uuid("specialization_id")
    .notNull()
    .references(() => specializations.id, { onDelete: "restrict" }),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  version: text("version").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  isDemo: boolean("is_demo").notNull().default(true),
  /** Free-text source citation for verified plans (e.g. official PDF + date). */
  sourceNote: text("source_note"),
  createdAt: createdAt(),
});

export const courses = pgTable(
  "courses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    universityId: uuid("university_id")
      .notNull()
      .references(() => universities.id, { onDelete: "restrict" }),
    facultyId: uuid("faculty_id").references(() => faculties.id, { onDelete: "set null" }),
    code: text("code").notNull(),
    nameAr: text("name_ar").notNull(),
    nameEn: text("name_en").notNull(),
    descriptionAr: text("description_ar"),
    descriptionEn: text("description_en"),
    creditHours: integer("credit_hours").notNull(),
    category: courseCategoryEnum("category").notNull().default("major"),
    level: integer("level"),
    isDemo: boolean("is_demo").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("courses_uni_code_uq").on(t.universityId, t.code),
    index("courses_name_trgm").using("gin", sql`(${t.nameEn} || ' ' || ${t.nameAr} || ' ' || ${t.code}) gin_trgm_ops`),
  ],
);

export const planCourses = pgTable(
  "plan_courses",
  {
    planId: uuid("plan_id")
      .notNull()
      .references(() => academicPlans.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "restrict" }),
    requirementType: requirementTypeEnum("requirement_type").notNull().default("compulsory"),
    recommendedYear: integer("recommended_year"),
    recommendedSemester: integer("recommended_semester"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.planId, t.courseId] })],
);

/**
 * A course is unlocked when EVERY prerequisite group of kind "prerequisite"
 * is satisfied: at least `minRequired` of the group's courses are completed.
 *  - "A AND B"            → two groups, each with one item, minRequired 1
 *  - "any 1 of A, B, C"   → one group with three items, minRequired 1
 * Co-requisite groups never lock a course; they are displayed as
 * "take together with".
 */
export const prerequisiteGroups = pgTable(
  "prerequisite_groups",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    kind: prereqKindEnum("kind").notNull().default("prerequisite"),
    minRequired: integer("min_required").notNull().default(1),
  },
  (t) => [index("prereq_groups_course_idx").on(t.courseId)],
);

export const prerequisiteItems = pgTable(
  "prerequisite_items",
  {
    groupId: uuid("group_id")
      .notNull()
      .references(() => prerequisiteGroups.id, { onDelete: "cascade" }),
    requiredCourseId: uuid("required_course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.groupId, t.requiredCourseId] })],
);

// ─── Profiles ──────────────────────────────────────────────────────────────
export const studentProfiles = pgTable("student_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  universityId: uuid("university_id").references(() => universities.id),
  facultyId: uuid("faculty_id").references(() => faculties.id),
  specializationId: uuid("specialization_id").references(() => specializations.id),
  planId: uuid("plan_id").references(() => academicPlans.id),
  academicYear: integer("academic_year"),
  verificationStatus: verificationStatusEnum("verification_status").notNull().default("unverified"),
  aiLanguage: aiLangPrefEnum("ai_language").notNull().default("auto"),
  theme: themePrefEnum("theme").notNull().default("system"),
  notifyEmail: boolean("notify_email").notNull().default(true),
  notifyPush: boolean("notify_push").notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const professorProfiles = pgTable("professor_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  title: text("title"),
  department: text("department"),
  universityId: uuid("university_id").references(() => universities.id),
  facultyId: uuid("faculty_id").references(() => faculties.id),
  verificationStatus: verificationStatusEnum("verification_status").notNull().default("pending"),
  reviewedBy: text("reviewed_by").references(() => user.id, { onDelete: "set null" }),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  reviewNote: text("review_note"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const studentCourses = pgTable(
  "student_courses",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    status: studentCourseStatusEnum("status").notNull().default("completed"),
    source: recordSourceEnum("source").notNull().default("self_reported"),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.courseId] })],
);

export const transcriptSubmissions = pgTable(
  "transcript_submissions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** Null once the file has been deleted after review (retention policy). */
    storageKey: text("storage_key"),
    mimeType: text("mime_type"),
    status: reviewStatusEnum("status").notNull().default("pending"),
    reviewedBy: text("reviewed_by").references(() => user.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewNote: text("review_note"),
    fileDeletedAt: timestamp("file_deleted_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("transcripts_status_idx").on(t.status)],
);

export const courseClaims = pgTable(
  "course_claims",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    professorId: text("professor_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    status: reviewStatusEnum("status").notNull().default("pending"),
    evidence: text("evidence").notNull(),
    reviewedBy: text("reviewed_by").references(() => user.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewNote: text("review_note"),
    createdAt: createdAt(),
  },
  (t) => [
    index("claims_status_idx").on(t.status),
    uniqueIndex("claims_prof_course_uq").on(t.professorId, t.courseId),
  ],
);

// ─── Materials & RAG ───────────────────────────────────────────────────────
export const materials = pgTable(
  "materials",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    uploaderId: text("uploader_id").references(() => user.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    description: text("description"),
    kind: materialKindEnum("kind").notNull().default("lecture"),
    chapter: integer("chapter"),
    lectureNumber: integer("lecture_number"),
    semesterLabel: text("semester_label"),
    academicYear: text("academic_year"),
    examType: text("exam_type"),
    visibility: visibilityEnum("visibility").notNull().default("shared"),
    status: contentStatusEnum("status").notNull().default("pending"),
    storageKey: text("storage_key").notNull(),
    originalFilename: text("original_filename").notNull(),
    fileType: text("file_type").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    sha256: text("sha256").notNull(),
    pageCount: integer("page_count"),
    locationUnit: text("location_unit"),
    extractionStatus: extractionStatusEnum("extraction_status").notNull().default("pending"),
    extractionError: text("extraction_error"),
    scanStatus: scanStatusEnum("scan_status").notNull().default("not_scanned"),
    indexedAt: timestamp("indexed_at", { withTimezone: true }),
    rightsDeclaration: boolean("rights_declaration").notNull().default(false),
    isDemo: boolean("is_demo").notNull().default(false),
    reviewedBy: text("reviewed_by").references(() => user.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewNote: text("review_note"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("materials_course_status_idx").on(t.courseId, t.status, t.visibility),
    index("materials_status_idx").on(t.status),
  ],
);

/** Extracted text per page / slide / section — powers the viewer and search. */
export const materialPages = pgTable(
  "material_pages",
  {
    materialId: uuid("material_id")
      .notNull()
      .references(() => materials.id, { onDelete: "cascade" }),
    pageNumber: integer("page_number").notNull(),
    heading: text("heading"),
    text: text("text").notNull(),
  },
  (t) => [primaryKey({ columns: [t.materialId, t.pageNumber] })],
);

export const documentChunks = pgTable(
  "document_chunks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    materialId: uuid("material_id")
      .notNull()
      .references(() => materials.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    chunkIndex: integer("chunk_index").notNull(),
    pageNumber: integer("page_number").notNull(),
    locationUnit: text("location_unit").notNull(),
    heading: text("heading"),
    content: text("content").notNull(),
    embedding: vector("embedding"),
    createdAt: createdAt(),
  },
  (t) => [
    index("chunks_course_idx").on(t.courseId),
    index("chunks_material_idx").on(t.materialId),
    index("chunks_embedding_hnsw").using("hnsw", t.embedding.op("vector_cosine_ops")),
    index("chunks_fts_idx").using("gin", sql`to_tsvector('simple', ${t.content})`),
  ],
);

export const chatThreads = pgTable(
  "chat_threads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("threads_user_course_idx").on(t.userId, t.courseId)],
);

export type Citation = {
  chunkId: string;
  materialId: string;
  materialTitle: string;
  pageNumber: number;
  locationUnit: "page" | "slide" | "section";
  quote: string;
};

export const chatMessages = pgTable(
  "chat_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    threadId: uuid("thread_id")
      .notNull()
      .references(() => chatThreads.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["user", "assistant"] }).notNull(),
    content: text("content").notNull(),
    mode: chatModeEnum("mode").notNull().default("grounded"),
    citations: jsonb("citations").$type<Citation[]>().notNull().default([]),
    /** answered = grounded answer; not_found = refused; general = labeled general knowledge; demo = no LLM. */
    outcome: text("outcome", { enum: ["answered", "not_found", "general", "demo", "error"] }),
    createdAt: createdAt(),
  },
  (t) => [index("messages_thread_idx").on(t.threadId)],
);

export const aiUsage = pgTable(
  "ai_usage",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    feature: text("feature", { enum: ["chat", "practice_generation", "practice_grading"] }).notNull(),
    model: text("model").notNull(),
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    cacheReadTokens: integer("cache_read_tokens").notNull().default(0),
    /** Estimated cost in micro-USD (1e-6 USD). */
    costMicros: integer("cost_micros").notNull().default(0),
    countsTowardQuota: boolean("counts_toward_quota").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index("ai_usage_user_time_idx").on(t.userId, t.createdAt)],
);

/**
 * Pseudonymous learning events for professor analytics. `actorHash` is an
 * HMAC of the user id — it lets us count distinct students (for the minimum
 * cohort threshold) without linking events to identities. No question text.
 */
export const analyticsEvents = pgTable(
  "analytics_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    eventType: text("event_type", {
      enum: ["question_topic", "practice_answer", "material_view"],
    }).notNull(),
    topicKey: text("topic_key"),
    materialId: uuid("material_id").references(() => materials.id, { onDelete: "set null" }),
    chapter: integer("chapter"),
    correct: boolean("correct"),
    actorHash: text("actor_hash").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("analytics_course_type_idx").on(t.courseId, t.eventType)],
);

// ─── Practice ──────────────────────────────────────────────────────────────
export const practiceQuestions = pgTable(
  "practice_questions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    materialId: uuid("material_id").references(() => materials.id, { onDelete: "set null" }),
    chapter: integer("chapter"),
    type: questionTypeEnum("type").notNull(),
    difficulty: difficultyEnum("difficulty").notNull().default("medium"),
    language: localeEnum("language").notNull().default("en"),
    prompt: text("prompt").notNull(),
    options: jsonb("options").$type<string[]>(),
    /** mcq: option index as string; true_false: "true"/"false"; short: model answer. */
    correctAnswer: text("correct_answer").notNull(),
    explanation: text("explanation").notNull(),
    citations: jsonb("citations").$type<Citation[]>().notNull().default([]),
    source: questionSourceEnum("source").notNull(),
    /** Past exams: label exactly as provided by the uploader, never invented. */
    sourceLabel: text("source_label"),
    status: contentStatusEnum("status").notNull().default("approved"),
    /** AI-generated questions are private to the student who generated them. */
    ownerId: text("owner_id").references(() => user.id, { onDelete: "cascade" }),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("questions_course_idx").on(t.courseId, t.status)],
);

export const practiceAttempts = pgTable(
  "practice_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    questionId: uuid("question_id")
      .notNull()
      .references(() => practiceQuestions.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    answer: text("answer").notNull(),
    isCorrect: boolean("is_correct").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("attempts_user_course_idx").on(t.userId, t.courseId)],
);

// ─── Moderation, reports, rights ───────────────────────────────────────────
export const contentReports = pgTable(
  "content_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reporterId: text("reporter_id").references(() => user.id, { onDelete: "set null" }),
    targetType: text("target_type", {
      enum: ["material", "question", "chat_message", "course", "user"],
    }).notNull(),
    targetId: text("target_id").notNull(),
    reason: reportReasonEnum("reason").notNull(),
    details: text("details"),
    status: reportStatusEnum("status").notNull().default("open"),
    resolvedBy: text("resolved_by").references(() => user.id, { onDelete: "set null" }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    resolutionNote: text("resolution_note"),
    createdAt: createdAt(),
  },
  (t) => [index("reports_status_idx").on(t.status)],
);

export const copyrightRequests = pgTable("copyright_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  claimantName: text("claimant_name").notNull(),
  claimantEmail: text("claimant_email").notNull(),
  materialId: uuid("material_id").references(() => materials.id, { onDelete: "set null" }),
  workDescription: text("work_description").notNull(),
  details: text("details").notNull(),
  goodFaith: boolean("good_faith").notNull(),
  status: reportStatusEnum("status").notNull().default("open"),
  resolvedBy: text("resolved_by").references(() => user.id, { onDelete: "set null" }),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  resolutionNote: text("resolution_note"),
  createdAt: createdAt(),
});

export const moderationActions = pgTable("moderation_actions", {
  id: uuid("id").primaryKey().defaultRandom(),
  actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
  targetType: text("target_type").notNull(),
  targetId: text("target_id").notNull(),
  action: text("action").notNull(),
  note: text("note"),
  createdAt: createdAt(),
});

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    targetType: text("target_type"),
    targetId: text("target_id"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: createdAt(),
  },
  (t) => [index("audit_time_idx").on(t.createdAt)],
);

// ─── Notifications ─────────────────────────────────────────────────────────
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    params: jsonb("params").$type<Record<string, string>>().notNull().default({}),
    link: text("link"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("notifications_user_idx").on(t.userId, t.createdAt)],
);

export const pushSubscriptions = pgTable("push_subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  createdAt: createdAt(),
});

/** Every email the app produces. Without SMTP, status stays "logged" = NOT sent. */
export const emailOutbox = pgTable("email_outbox", {
  id: uuid("id").primaryKey().defaultRandom(),
  to: text("to").notNull(),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  status: text("status", { enum: ["logged", "sent", "failed"] }).notNull(),
  error: text("error"),
  createdAt: createdAt(),
});

export const platformSettings = pgTable("platform_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
  updatedAt: updatedAt(),
});
