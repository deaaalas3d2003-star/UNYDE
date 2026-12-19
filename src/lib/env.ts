import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  APP_URL: z.string().url().default("http://localhost:3000"),
  BETTER_AUTH_SECRET: z.string().min(16),
  FILE_SIGNING_SECRET: z.string().min(16),
  /** Reverse proxies in front of the app that append to X-Forwarded-For. */
  TRUSTED_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(1),
  STUDENT_ID_PATTERN: z.string().default("^[0-9]{6,10}$"),
  PROFESSOR_EMAIL_DOMAINS: z.string().default("hu.edu.jo"),
  ANTHROPIC_API_KEY: z.string().optional().default(""),
  AI_MODEL: z.string().default("claude-opus-5-5"),
  AI_EFFORT: z.enum(["low", "medium", "high", "xhigh", "max"]).default("medium"),
  AI_DAILY_LIMIT: z.coerce.number().int().positive().default(50),
  EMBEDDINGS_PROVIDER: z.enum(["local"]).default("local"),
  EMBEDDINGS_CACHE_DIR: z.string().default("./.cache/models"),
  STORAGE_DIR: z.string().default("./storage"),
  MAX_UPLOAD_MB: z.coerce.number().positive().default(25),
  CLAMAV_ADDRESS: z.string().optional().default(""),
  SMTP_URL: z.string().optional().default(""),
  EMAIL_FROM: z.string().default("UNYDE <no-reply@example.com>"),
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: z.string().optional().default(""),
  VAPID_PRIVATE_KEY: z.string().optional().default(""),
  VAPID_SUBJECT: z.string().default("mailto:admin@example.com"),
});

function load() {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid environment configuration: ${issues}. See .env.example.`);
  }
  return parsed.data;
}

export const env = load();

export const features = {
  get liveAI() {
    return env.ANTHROPIC_API_KEY.length > 0;
  },
  get smtp() {
    return env.SMTP_URL.length > 0;
  },
  get push() {
    return env.NEXT_PUBLIC_VAPID_PUBLIC_KEY.length > 0 && env.VAPID_PRIVATE_KEY.length > 0;
  },
  get malwareScan() {
    return env.CLAMAV_ADDRESS.length > 0;
  },
};
