import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";

/** Minimum number of distinct students behind ANY figure shown to a professor. */
export const MIN_COHORT = 5;

type Row = Record<string, unknown>;

/**
 * Aggregated, pseudonymous course insights. Events carry only an HMAC actor
 * hash (never a user id or question text). Every row shown must be backed by
 * at least MIN_COHORT distinct students; smaller groups are suppressed.
 */
export async function courseInsights(courseId: string) {
  const [overall] = (await db.execute(sql`
    SELECT count(DISTINCT actor_hash)::int AS students,
           count(*) FILTER (WHERE event_type = 'question_topic')::int AS questions,
           count(*) FILTER (WHERE event_type = 'question_topic' AND topic_key = 'unanswered')::int AS unanswered,
           count(DISTINCT actor_hash) FILTER (WHERE event_type = 'question_topic')::int AS askers
    FROM analytics_events WHERE course_id = ${courseId}`)) as unknown as { students: number; questions: number; unanswered: number; askers: number }[];

  if (!overall || overall.students < MIN_COHORT) return { enough: false as const, students: overall?.students ?? 0 };

  const topics = (await db.execute(sql`
    SELECT topic_key AS topic, count(*)::int AS n, count(DISTINCT actor_hash)::int AS students
    FROM analytics_events
    WHERE course_id = ${courseId} AND event_type = 'question_topic' AND topic_key <> 'unanswered'
    GROUP BY topic_key
    HAVING count(DISTINCT actor_hash) >= ${MIN_COHORT}
    ORDER BY n DESC LIMIT 10`)) as unknown as { topic: string; n: number; students: number }[];

  const practice = (await db.execute(sql`
    SELECT chapter, count(*)::int AS n, round(100.0 * avg(CASE WHEN correct THEN 1 ELSE 0 END))::int AS pct
    FROM analytics_events
    WHERE course_id = ${courseId} AND event_type = 'practice_answer'
    GROUP BY chapter
    HAVING count(DISTINCT actor_hash) >= ${MIN_COHORT}
    ORDER BY chapter NULLS LAST`)) as unknown as { chapter: number | null; n: number; pct: number }[];

  return {
    enough: true as const,
    students: overall.students,
    questions: overall.askers >= MIN_COHORT ? overall.questions : null,
    unansweredPct: overall.askers >= MIN_COHORT && overall.questions > 0 ? Math.round((overall.unanswered / overall.questions) * 100) : null,
    topics,
    practice,
  } satisfies Row;
}
