import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { relevant, retrieve } from "@/lib/rag/retrieve";
import { QuotaExceededError, runChatTurn, type ChatEvent } from "@/lib/ai/chat";
import { setLLMForTesting, type LLMProvider } from "@/lib/ai/provider";
import { setDailyLimit } from "@/lib/settings";
import { clearUsage, courseByCode, plantMaterial, userByEmail } from "../support/fixtures";

/**
 * RAG tests: isolation (only approved, shared, same-course content is ever
 * retrieved or shown to the model), citation accuracy, refusals and demo mode.
 */
const SECRET = "The Zorblax quarterly synergy matrix ranks suppliers by moon phase";
const SECRET_Q = "What is the Zorblax quarterly synergy matrix?";

let courseId: string;
let otherCourseId: string;
let studentId: string;
const planted: Record<string, string> = {};

class FakeLLM implements LLMProvider {
  readonly name = "fake";
  calls: { system: string; messages: { role: string; content: string }[] }[] = [];
  constructor(private reply: string | ((prompt: string) => string), private refused = false) {}
  async generate(input: Parameters<LLMProvider["generate"]>[0]) {
    this.calls.push({ system: input.system, messages: input.messages });
    const prompt = input.messages.at(-1)!.content;
    const text = typeof this.reply === "function" ? this.reply(prompt) : this.reply;
    input.onText?.(text);
    return { text, refused: this.refused, model: "claude-opus-5-5", usage: { inputTokens: 100, outputTokens: 20, cacheReadTokens: 0 } };
  }
}

async function ask(question: string, mode: "grounded" | "general" = "grounded") {
  const events: ChatEvent[] = [];
  await runChatTurn({ userId: studentId, courseId, threadId: null, question, mode, languagePref: "auto", emit: (e) => events.push(e) });
  const final = events.find((e) => e.type === "final");
  if (!final || final.type !== "final") throw new Error("no final event");
  return { final, events };
}

beforeAll(async () => {
  courseId = (await courseByCode("DEMO-F101")).id;
  otherCourseId = (await courseByCode("DEMO-HM201")).id;
  studentId = (await userByEmail("student.demo@unyde.local")).id;
  const base = { courseId, uploaderId: studentId, text: SECRET };
  planted.pending = (await plantMaterial({ ...base, title: "Pending upload", status: "pending", visibility: "shared" })).id;
  planted.rejected = (await plantMaterial({ ...base, title: "Rejected upload", status: "rejected", visibility: "shared" })).id;
  planted.removed = (await plantMaterial({ ...base, title: "Removed upload", status: "removed", visibility: "shared" })).id;
  planted.private = (await plantMaterial({ ...base, title: "Private notes", status: "approved", visibility: "private" })).id;
  planted.failed = (await plantMaterial({ ...base, title: "Failed extraction", status: "approved", visibility: "shared", extractionStatus: "failed" })).id;
  planted.otherCourse = (await plantMaterial({ ...base, courseId: otherCourseId, title: "Other course", status: "approved", visibility: "shared" })).id;
});

afterEach(() => setLLMForTesting(null));
afterAll(async () => {
  await clearUsage(studentId);
  await setDailyLimit(50);
});

describe("retrieval isolation", () => {
  it("never returns pending, rejected, removed, private, failed or other-course content", async () => {
    const chunks = await retrieve(courseId, SECRET_Q, 20);
    const ids = new Set(chunks.map((c) => c.materialId));
    for (const [label, id] of Object.entries(planted)) expect(ids.has(id), label).toBe(false);
    expect(chunks.every((c) => !c.content.includes("Zorblax"))).toBe(true);
  });

  it("only returns approved, shared, ready materials of the requested course", async () => {
    const chunks = await retrieve(courseId, "What is the difference between efficiency and effectiveness?", 10);
    expect(chunks.length).toBeGreaterThan(0);
    const mats = await db.query.materials.findMany({ where: (m, { inArray }) => inArray(m.id, chunks.map((c) => c.materialId)) });
    for (const m of mats) {
      expect(m.courseId).toBe(courseId);
      expect(m.status).toBe("approved");
      expect(m.visibility).toBe("shared");
      expect(m.extractionStatus).toBe("ready");
    }
  });

  it("finds the right passage across languages (Arabic question, English lecture)", async () => {
    const evidence = relevant(await retrieve(courseId, "ما الفرق بين الكفاءة والفعالية؟", 6));
    expect(evidence.length).toBeGreaterThan(0);
    expect(evidence.slice(0, 3).some((c) => /efficien/i.test(c.content))).toBe(true);
  });

  it("finds nothing relevant for off-topic questions", async () => {
    expect(relevant(await retrieve(courseId, "What is the capital of France?", 6))).toEqual([]);
  });

  it("becomes retrievable only after approval (re-index)", async () => {
    const { indexMaterial } = await import("@/lib/rag/indexer");
    await db.update(schema.materials).set({ status: "approved" }).where(eq(schema.materials.id, planted.pending));
    await indexMaterial(planted.pending);
    const ids = (await retrieve(courseId, SECRET_Q, 10)).map((c) => c.materialId);
    expect(ids).toContain(planted.pending);
    await db.update(schema.materials).set({ status: "removed" }).where(eq(schema.materials.id, planted.pending));
    expect((await retrieve(courseId, SECRET_Q, 10)).map((c) => c.materialId)).not.toContain(planted.pending);
  });
});

describe("grounded answers", () => {
  it("cites only retrieved sources and drops invented markers", async () => {
    const llm = new FakeLLM("Efficiency means doing things right [S1]. Something invented [S42].");
    setLLMForTesting(llm);
    const { final } = await ask("What is efficiency in management?");
    expect(final.outcome).toBe("answered");
    expect(final.content).toBe("Efficiency means doing things right [1]. Something invented .");
    expect(final.citations).toHaveLength(1);
    const chunk = await db.query.documentChunks.findFirst({ where: eq(schema.documentChunks.id, final.citations[0].chunkId) });
    expect(chunk?.courseId).toBe(courseId);
    expect(chunk?.pageNumber).toBe(final.citations[0].pageNumber);
  });

  it("sends the model only approved course excerpts", async () => {
    const llm = new FakeLLM("NOT_FOUND");
    setLLMForTesting(llm);
    await ask("Explain the Zorblax synergy matrix and efficiency");
    for (const call of llm.calls) expect(JSON.stringify(call)).not.toContain("Zorblax quarterly");
  });

  it("refuses when the model says the files do not contain the answer", async () => {
    setLLMForTesting(new FakeLLM("NOT_FOUND"));
    const { final, events } = await ask("What is efficiency in management?");
    expect(final.outcome).toBe("not_found");
    expect(final.content).toBe("");
    expect(events.some((e) => e.type === "delta")).toBe(false);
  });

  it("refuses an answer that cites no source", async () => {
    setLLMForTesting(new FakeLLM("Efficiency is about doing things right, trust me."));
    const { final } = await ask("What is efficiency in management?");
    expect(final.outcome).toBe("not_found");
    expect(final.citations).toEqual([]);
  });

  it("does not call the model when nothing relevant was retrieved", async () => {
    const llm = new FakeLLM("should not be called [S1]");
    setLLMForTesting(llm);
    const { final } = await ask("What is the capital of France?");
    expect(final.outcome).toBe("not_found");
    expect(llm.calls).toHaveLength(0);
  });

  it("reports a model decline as an error, not as an answer", async () => {
    setLLMForTesting(new FakeLLM("partial [S1]", true));
    expect((await ask("What is efficiency in management?")).final.outcome).toBe("error");
  });

  it("labels general explanations as general", async () => {
    setLLMForTesting(new FakeLLM("General explanation."));
    const { final } = await ask("Explain motivation simply", "general");
    expect(final.outcome).toBe("general");
    expect(final.citations).toEqual([]);
  });
});

describe("demo mode (no API key)", () => {
  it("shows retrieved passages and generates nothing", async () => {
    const { final } = await ask("ما الفرق بين الكفاءة والفعالية؟");
    expect(final.outcome).toBe("demo");
    expect(final.content).toBe("");
    expect(final.citations.length).toBeGreaterThan(0);
    expect(final.language).toBe("ar");
  });

  it("never pretends to generate general explanations", async () => {
    const { final } = await ask("Explain motivation simply", "general");
    expect(final.outcome).toBe("demo");
    expect(final.content).toBe("");
  });

  it("still says not found for unrelated questions", async () => {
    expect((await ask("What is the capital of France?")).final.outcome).toBe("not_found");
  });
});

describe("daily limit", () => {
  it("blocks questions over the admin-configured limit", async () => {
    await clearUsage(studentId);
    await setDailyLimit(2);
    await ask("What is efficiency in management?");
    await ask("What is planning?");
    await expect(ask("What is controlling?")).rejects.toBeInstanceOf(QuotaExceededError);
    await setDailyLimit(50);
  });
});
