/**
 * Format of an OFFICIAL academic data file (study plan) for UNYDE.
 * Every file must say where its data came from (`source`), and nothing in it
 * is ever marked as demo. See data/official-plan.template.json.
 */
import { z } from "zod";

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "lowercase-with-dashes");
const code = z.string().trim().min(2).max(20).regex(/^[A-Za-z0-9][A-Za-z0-9 _.-]*$/, "letters, digits, space, - _ .");
const nameAr = z.string().trim().min(2).max(200);
const nameEn = z.string().trim().min(2).max(200);

const group = z.object({
  /** course codes; the group is met when `min` of them are completed */
  anyOf: z.array(code).min(1),
  min: z.number().int().min(1).optional(),
});

export const courseSchema = z.object({
  code,
  nameAr,
  nameEn,
  descriptionAr: z.string().trim().max(4000).optional(),
  descriptionEn: z.string().trim().max(4000).optional(),
  creditHours: z.number().int().min(0).max(12),
  category: z.enum(["university", "faculty", "major"]),
  level: z.number().int().min(1).max(7).optional(),
  /** faculty slug from this file (omit for university-wide courses) */
  faculty: slug.optional(),
  /** every group must be met (AND); inside a group, any `min` of `anyOf` (OR) */
  prerequisites: z.array(group).default([]),
  corequisites: z.array(group).default([]),
});

const planCourse = z.object({
  code,
  requirement: z.enum(["compulsory", "elective"]).default("compulsory"),
  year: z.number().int().min(1).max(7).optional(),
  semester: z.number().int().min(1).max(3).optional(),
});

const plan = z.object({
  nameAr,
  nameEn,
  /** e.g. "2024/2025" — must be new for this specialization */
  version: z.string().trim().min(1).max(40),
  courses: z.array(planCourse).min(1),
});

export const importFileSchema = z.object({
  source: z.object({
    /** Required. Where this came from: document title, issuing office, date, link. */
    note: z.string().trim().min(15, "describe the official source (title, office, date, link)").max(1000),
    url: z.string().url().optional(),
    /** date the official document was issued or retrieved (YYYY-MM-DD) */
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }),
  university: z.object({ slug, nameAr, nameEn }),
  faculties: z
    .array(
      z.object({
        slug,
        nameAr,
        nameEn,
        specializations: z.array(z.object({ slug, nameAr, nameEn, plan: plan.optional() })).default([]),
      }),
    )
    .min(1),
  courses: z.array(courseSchema).min(1),
});

export type ImportFile = z.infer<typeof importFileSchema>;

/**
 * Checks that only the file itself can answer: duplicate codes, unknown
 * references, impossible "min" values and prerequisite cycles.
 * `knownCodes` are official course codes already in the database.
 */
export function crossCheck(file: ImportFile, knownCodes: Set<string> = new Set()): string[] {
  const errors: string[] = [];
  if (JSON.stringify(file).includes("REPLACE-ME")) errors.push("the file still contains REPLACE-ME placeholders from the template");
  const codes = new Set<string>();
  for (const c of file.courses) {
    if (codes.has(c.code)) errors.push(`course ${c.code}: listed twice`);
    codes.add(c.code);
    if (/^DEMO-/i.test(c.code)) errors.push(`course ${c.code}: DEMO- codes are reserved for demo data`);
  }
  const exists = (x: string) => codes.has(x) || knownCodes.has(x);
  const facultySlugs = new Set(file.faculties.map((f) => f.slug));
  if (facultySlugs.size !== file.faculties.length) errors.push("faculties: a slug is listed twice");

  for (const c of file.courses) {
    if (c.faculty && !facultySlugs.has(c.faculty)) errors.push(`course ${c.code}: faculty "${c.faculty}" is not in this file`);
    for (const [kind, groups] of [["prerequisite", c.prerequisites], ["corequisite", c.corequisites]] as const) {
      for (const g of groups) {
        if ((g.min ?? 1) > g.anyOf.length) errors.push(`course ${c.code}: ${kind} needs ${g.min} of only ${g.anyOf.length} courses`);
        for (const r of g.anyOf) {
          if (r === c.code) errors.push(`course ${c.code}: cannot be its own ${kind}`);
          else if (!exists(r)) errors.push(`course ${c.code}: ${kind} ${r} is not in this file or the database`);
        }
      }
    }
  }

  for (const f of file.faculties) {
    const specSlugs = new Set<string>();
    for (const s of f.specializations) {
      if (specSlugs.has(s.slug)) errors.push(`faculty ${f.slug}: specialization ${s.slug} listed twice`);
      specSlugs.add(s.slug);
      const seen = new Set<string>();
      for (const pc of s.plan?.courses ?? []) {
        if (seen.has(pc.code)) errors.push(`plan ${s.slug}: course ${pc.code} listed twice`);
        seen.add(pc.code);
        if (!exists(pc.code)) errors.push(`plan ${s.slug}: course ${pc.code} is not in this file or the database`);
      }
    }
  }

  // Prerequisite cycles (only among courses in this file).
  const edges = new Map(file.courses.map((c) => [c.code, c.prerequisites.flatMap((g) => g.anyOf).filter((x) => codes.has(x))]));
  const state = new Map<string, 1 | 2>();
  const visit = (n: string, path: string[]): void => {
    if (state.get(n) === 2) return;
    if (state.get(n) === 1) {
      errors.push(`prerequisite cycle: ${[...path.slice(path.indexOf(n)), n].join(" → ")}`);
      return;
    }
    state.set(n, 1);
    for (const m of edges.get(n) ?? []) visit(m, [...path, n]);
    state.set(n, 2);
  };
  for (const c of codes) visit(c, []);
  return errors;
}
