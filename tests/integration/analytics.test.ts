import { beforeAll, describe, expect, it } from "vitest";
import { db, schema } from "@/db";
import { courseInsights, MIN_COHORT } from "@/lib/analytics";
import { actorHash } from "@/lib/storage";

/** Professors only ever see aggregates backed by at least MIN_COHORT students. */
let courseId: string;

async function events(actors: number, topic: string, eventType: "question_topic" | "practice_answer" = "question_topic", chapter: number | null = null) {
  await db.insert(schema.analyticsEvents).values(
    Array.from({ length: actors }, (_, i) => ({
      courseId,
      eventType,
      topicKey: eventType === "question_topic" ? topic : null,
      chapter,
      correct: eventType === "practice_answer" ? i % 2 === 0 : null,
      actorHash: actorHash(`analytics-${topic}-${i}`),
    })),
  );
}

beforeAll(async () => {
  const [c] = await db.select().from(schema.courses).limit(1);
  // Use a fresh copy of a course so seeded events don't interfere.
  const [course] = await db
    .insert(schema.courses)
    .values({ ...c, id: undefined, code: `TEST-AN-${Date.now()}`, createdAt: undefined, updatedAt: undefined })
    .returning();
  courseId = course.id;
});

describe("analytics privacy threshold", () => {
  it(`shows nothing below ${MIN_COHORT} students`, async () => {
    await events(MIN_COHORT - 1, "small-topic");
    const r = await courseInsights(courseId);
    expect(r.enough).toBe(false);
    expect(r).not.toHaveProperty("topics");
  });

  it("suppresses individual topics and chapters with fewer than the threshold", async () => {
    await events(MIN_COHORT + 2, "big-topic");
    await events(2, "rare-topic");
    await events(MIN_COHORT, "", "practice_answer", 1);
    await events(3, "", "practice_answer", 2);
    const r = await courseInsights(courseId);
    expect(r.enough).toBe(true);
    if (!r.enough) return;
    const topics = r.topics.map((t) => t.topic);
    expect(topics).toContain("big-topic");
    expect(topics).not.toContain("rare-topic");
    expect(topics).not.toContain("small-topic");
    expect(r.practice.map((p) => p.chapter)).toEqual([1]);
  });

  it("stores no user ids or question text", async () => {
    const cols = Object.keys(schema.analyticsEvents);
    expect(cols).not.toContain("userId");
    expect(cols).not.toContain("question");
  });
});
