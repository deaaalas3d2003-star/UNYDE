/**
 * Degree-plan engine. Pure functions (no DB) so they are easy to unit-test.
 *
 * Rules:
 *  - A course is COMPLETED when the student recorded it as completed.
 *  - It is IN_PROGRESS when recorded as currently taken.
 *  - Otherwise it is AVAILABLE when every prerequisite group is satisfied:
 *    at least `minRequired` of the group's courses are completed.
 *  - Otherwise it is LOCKED; `missing` lists the unmet groups.
 *  - Co-requisite groups never lock a course (they may be taken together).
 */

export type CourseState = "completed" | "in_progress" | "available" | "locked";

export type PlanCourseInput = {
  id: string;
  creditHours: number;
  requirementType: "compulsory" | "elective";
};

export type PrereqGroupInput = {
  id: string;
  courseId: string;
  kind: "prerequisite" | "corequisite";
  minRequired: number;
  courseIds: string[];
};

export type StudentRecordInput = {
  courseId: string;
  status: "completed" | "in_progress";
};

export type UnmetGroup = { groupId: string; minRequired: number; courseIds: string[]; completedCount: number };

export type CourseEvaluation = {
  courseId: string;
  state: CourseState;
  missing: UnmetGroup[];
  corequisites: string[][];
};

export function evaluatePlan(
  planCourses: PlanCourseInput[],
  groups: PrereqGroupInput[],
  records: StudentRecordInput[],
): Map<string, CourseEvaluation> {
  const completed = new Set(records.filter((r) => r.status === "completed").map((r) => r.courseId));
  const inProgress = new Set(records.filter((r) => r.status === "in_progress").map((r) => r.courseId));

  const groupsByCourse = new Map<string, PrereqGroupInput[]>();
  for (const g of groups) {
    const list = groupsByCourse.get(g.courseId) ?? [];
    list.push(g);
    groupsByCourse.set(g.courseId, list);
  }

  const result = new Map<string, CourseEvaluation>();
  for (const course of planCourses) {
    const courseGroups = groupsByCourse.get(course.id) ?? [];
    const missing: UnmetGroup[] = [];
    const corequisites: string[][] = [];

    for (const g of courseGroups) {
      if (g.kind === "corequisite") {
        corequisites.push(g.courseIds);
        continue;
      }
      const completedCount = g.courseIds.filter((id) => completed.has(id)).length;
      const required = Math.min(Math.max(g.minRequired, 1), g.courseIds.length);
      if (completedCount < required) {
        missing.push({ groupId: g.id, minRequired: required, courseIds: g.courseIds, completedCount });
      }
    }

    let state: CourseState;
    if (completed.has(course.id)) state = "completed";
    else if (inProgress.has(course.id)) state = "in_progress";
    else state = missing.length === 0 ? "available" : "locked";

    result.set(course.id, { courseId: course.id, state, missing, corequisites });
  }
  return result;
}

export type PlanProgress = {
  totalCourses: number;
  completedCourses: number;
  inProgressCourses: number;
  availableCourses: number;
  lockedCourses: number;
  remainingCourses: number;
  totalCredits: number;
  completedCredits: number;
  remainingCredits: number;
  percent: number;
};

export function summarizeProgress(
  planCourses: PlanCourseInput[],
  evaluation: Map<string, CourseEvaluation>,
): PlanProgress {
  let completedCourses = 0,
    inProgressCourses = 0,
    availableCourses = 0,
    lockedCourses = 0,
    totalCredits = 0,
    completedCredits = 0;
  for (const c of planCourses) {
    totalCredits += c.creditHours;
    const state = evaluation.get(c.id)?.state;
    if (state === "completed") {
      completedCourses++;
      completedCredits += c.creditHours;
    } else if (state === "in_progress") inProgressCourses++;
    else if (state === "available") availableCourses++;
    else lockedCourses++;
  }
  const totalCourses = planCourses.length;
  return {
    totalCourses,
    completedCourses,
    inProgressCourses,
    availableCourses,
    lockedCourses,
    remainingCourses: totalCourses - completedCourses,
    totalCredits,
    completedCredits,
    remainingCredits: totalCredits - completedCredits,
    percent: totalCredits === 0 ? 0 : (completedCredits / totalCredits) * 100,
  };
}

/**
 * Detects cycles in the prerequisite graph (admin data validation).
 * Returns the ids of one cycle, or null.
 */
export function findPrerequisiteCycle(groups: PrereqGroupInput[]): string[] | null {
  const edges = new Map<string, Set<string>>();
  for (const g of groups) {
    if (g.kind !== "prerequisite") continue;
    const set = edges.get(g.courseId) ?? new Set<string>();
    g.courseIds.forEach((id) => set.add(id));
    edges.set(g.courseId, set);
  }
  const WHITE = 0,
    GREY = 1,
    BLACK = 2;
  const color = new Map<string, number>();
  const stack: string[] = [];

  const visit = (node: string): string[] | null => {
    color.set(node, GREY);
    stack.push(node);
    for (const next of edges.get(node) ?? []) {
      const c = color.get(next) ?? WHITE;
      if (c === GREY) return [...stack.slice(stack.indexOf(next)), next];
      if (c === WHITE) {
        const found = visit(next);
        if (found) return found;
      }
    }
    stack.pop();
    color.set(node, BLACK);
    return null;
  };

  for (const node of edges.keys()) {
    if ((color.get(node) ?? WHITE) === WHITE) {
      const found = visit(node);
      if (found) return found;
    }
  }
  return null;
}

/**
 * Validates a student's self-reported completed set: a course can only be
 * marked completed if its prerequisites are also completed (prevents
 * inconsistent records). Returns course ids that violate the rule.
 */
export function inconsistentCompletions(groups: PrereqGroupInput[], completedIds: string[]): string[] {
  const completed = new Set(completedIds);
  const bad: string[] = [];
  for (const id of completedIds) {
    const own = groups.filter((g) => g.courseId === id && g.kind === "prerequisite");
    const ok = own.every((g) => {
      const required = Math.min(Math.max(g.minRequired, 1), g.courseIds.length);
      return g.courseIds.filter((c) => completed.has(c)).length >= required;
    });
    if (!ok) bad.push(id);
  }
  return bad;
}
