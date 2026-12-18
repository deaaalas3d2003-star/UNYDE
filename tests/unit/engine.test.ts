import { describe, expect, it } from "vitest";
import {
  evaluatePlan,
  findPrerequisiteCycle,
  inconsistentCompletions,
  summarizeProgress,
  type PlanCourseInput,
  type PrereqGroupInput,
} from "@/lib/academic/engine";

const c = (id: string, creditHours = 3): PlanCourseInput => ({ id, creditHours, requirementType: "compulsory" });
const pre = (id: string, courseId: string, courseIds: string[], minRequired = courseIds.length): PrereqGroupInput => ({
  id,
  courseId,
  kind: "prerequisite",
  minRequired,
  courseIds,
});

describe("degree-plan engine", () => {
  const plan = [c("A"), c("B"), c("C"), c("D"), c("E", 1)];
  const groups: PrereqGroupInput[] = [
    pre("g1", "B", ["A"]),
    pre("g2", "C", ["A", "B"]), // AND
    pre("g3", "D", ["A", "B", "E"], 1), // OR (any one)
    { id: "g4", courseId: "E", kind: "corequisite", minRequired: 1, courseIds: ["A"] },
  ];

  it("unlocks a course only when every prerequisite group is satisfied", () => {
    const ev = evaluatePlan(plan, groups, []);
    expect(ev.get("A")!.state).toBe("available");
    expect(ev.get("B")!.state).toBe("locked");
    expect(ev.get("B")!.missing[0]).toMatchObject({ groupId: "g1", completedCount: 0, minRequired: 1 });
    expect(ev.get("C")!.state).toBe("locked");
    expect(ev.get("D")!.state).toBe("locked");
  });

  it("supports AND and OR (min-of-n) groups", () => {
    const ev = evaluatePlan(plan, groups, [{ courseId: "A", status: "completed" }]);
    expect(ev.get("B")!.state).toBe("available");
    expect(ev.get("C")!.state).toBe("locked"); // needs A AND B
    expect(ev.get("C")!.missing[0].completedCount).toBe(1);
    expect(ev.get("D")!.state).toBe("available"); // A OR B OR E
  });

  it("never locks a course because of a co-requisite", () => {
    const ev = evaluatePlan(plan, groups, []);
    expect(ev.get("E")!.state).toBe("available");
    expect(ev.get("E")!.corequisites).toEqual([["A"]]);
  });

  it("marks completed and in-progress courses regardless of prerequisites", () => {
    const ev = evaluatePlan(plan, groups, [
      { courseId: "A", status: "completed" },
      { courseId: "C", status: "in_progress" },
    ]);
    expect(ev.get("A")!.state).toBe("completed");
    expect(ev.get("C")!.state).toBe("in_progress");
  });

  it("clamps an invalid minRequired into [1, n]", () => {
    const ev = evaluatePlan([c("X"), c("Y")], [pre("g", "Y", ["X"], 0)], []);
    expect(ev.get("Y")!.state).toBe("locked");
    const ev2 = evaluatePlan([c("X"), c("Y")], [pre("g", "Y", ["X"], 9)], [{ courseId: "X", status: "completed" }]);
    expect(ev2.get("Y")!.state).toBe("available");
  });

  it("summarizes progress by credit hours", () => {
    const ev = evaluatePlan(plan, groups, [
      { courseId: "A", status: "completed" },
      { courseId: "E", status: "completed" },
      { courseId: "B", status: "in_progress" },
    ]);
    const p = summarizeProgress(plan, ev);
    expect(p).toMatchObject({
      totalCourses: 5,
      completedCourses: 2,
      inProgressCourses: 1,
      totalCredits: 13,
      completedCredits: 4,
      remainingCredits: 9,
      remainingCourses: 3,
    });
    expect(p.percent).toBeCloseTo((4 / 13) * 100);
    expect(summarizeProgress([], new Map()).percent).toBe(0);
  });

  it("detects prerequisite cycles", () => {
    expect(findPrerequisiteCycle(groups)).toBeNull();
    const cycle = findPrerequisiteCycle([pre("1", "A", ["B"]), pre("2", "B", ["C"]), pre("3", "C", ["A"])]);
    expect(cycle).not.toBeNull();
    expect(cycle![0]).toBe(cycle![cycle!.length - 1]);
    expect(findPrerequisiteCycle([pre("s", "A", ["A"])])).toEqual(["A", "A"]);
  });

  it("flags completions whose prerequisites are not completed", () => {
    expect(inconsistentCompletions(groups, ["A", "B"])).toEqual([]);
    expect(inconsistentCompletions(groups, ["C"])).toEqual(["C"]);
    expect(inconsistentCompletions(groups, ["E", "D"])).toEqual([]);
  });
});
