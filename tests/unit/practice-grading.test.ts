import { describe, expect, it } from "vitest";
import { gradeObjective } from "@/lib/practice/service";

describe("practice grading", () => {
  it("grades MCQ by option index and true/false exactly", () => {
    expect(gradeObjective({ type: "mcq", correctAnswer: "2", options: ["a", "b", "c"] }, "2")).toBe(true);
    expect(gradeObjective({ type: "mcq", correctAnswer: "2", options: ["a", "b", "c"] }, "1")).toBe(false);
    expect(gradeObjective({ type: "true_false", correctAnswer: "false", options: null }, "false")).toBe(true);
    expect(gradeObjective({ type: "true_false", correctAnswer: "false", options: null }, "true")).toBe(false);
  });

  it("accepts an exact short answer (case, punctuation and Arabic diacritics ignored)", () => {
    expect(gradeObjective({ type: "short", correctAnswer: "Time-bound", options: null }, "time bound")).toBe(true);
    expect(gradeObjective({ type: "short", correctAnswer: "الكفاءة", options: null }, "الْكَفَاءَة")).toBe(true);
  });

  it("leaves other short answers to self-assessment instead of marking them wrong", () => {
    expect(gradeObjective({ type: "short", correctAnswer: "Time-bound", options: null }, "deadline based")).toBeNull();
    expect(gradeObjective({ type: "short", correctAnswer: "x", options: null }, "")).toBeNull();
  });
});
