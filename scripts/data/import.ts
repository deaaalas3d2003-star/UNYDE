/**
 * Import OFFICIAL academic data (faculties, specializations, courses,
 * prerequisites and a study plan) from a JSON file.
 *
 *   npm run data:import -- data/my-plan.json           # check only, changes nothing
 *   npm run data:import -- data/my-plan.json --apply   # write it
 *
 * Every imported row is marked verified (isDemo = false) and the plan keeps the
 * file's source note. The import is one transaction: all of it or nothing.
 * Existing students keep the plan they chose; new students get the new plan.
 */
import "../load-env";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { crossCheck, importFileSchema, type ImportFile } from "./import-schema";

function sourceText(f: ImportFile) {
  return [f.source.note, f.source.url ? `URL: ${f.source.url}` : null, `Date: ${f.source.date}`].filter(Boolean).join(" — ");
}

async function main() {
  const args = process.argv.slice(2);
  const path = args.find((a) => !a.startsWith("--"));
  const apply = args.includes("--apply");
  if (!path) {
    console.error("Usage: npm run data:import -- <file.json> [--apply]");
    process.exit(2);
  }
  const raw = await readFile(path, "utf8");
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch (e) {
    console.error(`✗ ${path} is not valid JSON: ${(e as Error).message}`);
    process.exit(1);
  }
  const parsed = importFileSchema.safeParse(json);
  if (!parsed.success) {
    console.error(`✗ ${path} does not match the format (nothing was changed):`);
    for (const i of parsed.error.issues) console.error(`  - ${i.path.join(".") || "(file)"}: ${i.message}`);
    process.exit(1);
  }
  const file = parsed.data;

  const uni = await db.query.universities.findFirst({ where: eq(schema.universities.slug, file.university.slug) });
  const known = new Set(
    uni
      ? (
          await db
            .select({ code: schema.courses.code })
            .from(schema.courses)
            .where(and(eq(schema.courses.universityId, uni.id), eq(schema.courses.isDemo, false)))
        ).map((r) => r.code)
      : [],
  );
  const errors = crossCheck(file, known);
  if (uni) {
    for (const f of file.faculties) {
      const fac = await db.query.faculties.findFirst({ where: and(eq(schema.faculties.universityId, uni.id), eq(schema.faculties.slug, f.slug)) });
      if (!fac) continue;
      for (const s of f.specializations) {
        if (!s.plan) continue;
        const spec = await db.query.specializations.findFirst({ where: and(eq(schema.specializations.facultyId, fac.id), eq(schema.specializations.slug, s.slug)) });
        if (!spec) continue;
        const dup = await db.query.academicPlans.findFirst({
          where: and(eq(schema.academicPlans.specializationId, spec.id), eq(schema.academicPlans.version, s.plan.version)),
        });
        if (dup) errors.push(`plan ${s.slug}: version "${s.plan.version}" already exists; plans are never overwritten, use a new version`);
      }
    }
  }
  if (errors.length) {
    console.error(`✗ ${path} has ${errors.length} problem(s) (nothing was changed):`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  const existingCodes = new Set(
    uni ? (await db.select({ code: schema.courses.code }).from(schema.courses).where(eq(schema.courses.universityId, uni.id))).map((r) => r.code) : [],
  );
  const newCourses = file.courses.filter((c) => !existingCodes.has(c.code)).length;
  const plans = file.faculties.flatMap((f) => f.specializations.filter((s) => s.plan));
  console.log(`✓ ${path} is valid`);
  console.log(`  source: ${sourceText(file)}`);
  console.log(`  university: ${file.university.nameEn}${uni ? " (exists)" : " (new)"}`);
  console.log(`  faculties: ${file.faculties.length}, specializations: ${file.faculties.reduce((n, f) => n + f.specializations.length, 0)}, plans: ${plans.length}`);
  console.log(`  courses: ${file.courses.length} (${newCourses} new, ${file.courses.length - newCourses} updated)`);
  if (!apply) {
    console.log("\nCheck only: nothing was changed. Run again with --apply to import.");
    process.exit(0);
  }

  const note = sourceText(file);
  const counts = await db.transaction(async (tx) => {
    const [u] = await tx
      .insert(schema.universities)
      .values({ slug: file.university.slug, nameAr: file.university.nameAr, nameEn: file.university.nameEn, isDemo: false })
      .onConflictDoUpdate({ target: schema.universities.slug, set: { nameAr: file.university.nameAr, nameEn: file.university.nameEn, isDemo: false } })
      .returning();

    const facultyIds = new Map<string, string>();
    const specIds = new Map<string, string>();
    for (const f of file.faculties) {
      const [fac] = await tx
        .insert(schema.faculties)
        .values({ universityId: u.id, slug: f.slug, nameAr: f.nameAr, nameEn: f.nameEn, isDemo: false })
        .onConflictDoUpdate({ target: [schema.faculties.universityId, schema.faculties.slug], set: { nameAr: f.nameAr, nameEn: f.nameEn, isDemo: false } })
        .returning();
      facultyIds.set(f.slug, fac.id);
      for (const s of f.specializations) {
        const [spec] = await tx
          .insert(schema.specializations)
          .values({ facultyId: fac.id, slug: s.slug, nameAr: s.nameAr, nameEn: s.nameEn, isDemo: false })
          .onConflictDoUpdate({ target: [schema.specializations.facultyId, schema.specializations.slug], set: { nameAr: s.nameAr, nameEn: s.nameEn, isDemo: false } })
          .returning();
        specIds.set(`${f.slug}/${s.slug}`, spec.id);
      }
    }

    const courseIds = new Map<string, string>();
    for (const c of file.courses) {
      const values = {
        universityId: u.id,
        facultyId: c.faculty ? facultyIds.get(c.faculty)! : null,
        code: c.code,
        nameAr: c.nameAr,
        nameEn: c.nameEn,
        descriptionAr: c.descriptionAr ?? null,
        descriptionEn: c.descriptionEn ?? null,
        creditHours: c.creditHours,
        category: c.category,
        level: c.level ?? null,
        isDemo: false,
      };
      const { universityId: _u, code: _c, ...set } = values;
      void _u;
      void _c;
      const [row] = await tx
        .insert(schema.courses)
        .values(values)
        .onConflictDoUpdate({ target: [schema.courses.universityId, schema.courses.code], set: { ...set, updatedAt: new Date() } })
        .returning({ id: schema.courses.id });
      courseIds.set(c.code, row.id);
    }
    // Resolve references to official courses already in the database.
    const missing = [...new Set(file.courses.flatMap((c) => [...c.prerequisites, ...c.corequisites].flatMap((g) => g.anyOf)))].filter((x) => !courseIds.has(x));
    const planRefs = file.faculties.flatMap((f) => f.specializations.flatMap((s) => s.plan?.courses.map((p) => p.code) ?? [])).filter((x) => !courseIds.has(x));
    const lookup = [...new Set([...missing, ...planRefs])];
    if (lookup.length) {
      const rows = await tx
        .select({ id: schema.courses.id, code: schema.courses.code })
        .from(schema.courses)
        .where(and(eq(schema.courses.universityId, u.id), inArray(schema.courses.code, lookup)));
      for (const r of rows) courseIds.set(r.code, r.id);
    }

    // Prerequisites: the file is the full truth for each course it lists.
    const imported = file.courses.map((c) => courseIds.get(c.code)!);
    await tx.delete(schema.prerequisiteGroups).where(inArray(schema.prerequisiteGroups.courseId, imported));
    let groups = 0;
    for (const c of file.courses) {
      for (const [kind, list] of [["prerequisite", c.prerequisites], ["corequisite", c.corequisites]] as const) {
        for (const g of list) {
          const [grp] = await tx
            .insert(schema.prerequisiteGroups)
            .values({ courseId: courseIds.get(c.code)!, kind, minRequired: g.min ?? 1 })
            .returning();
          await tx.insert(schema.prerequisiteItems).values([...new Set(g.anyOf)].map((r) => ({ groupId: grp.id, requiredCourseId: courseIds.get(r)! })));
          groups++;
        }
      }
    }

    let planCount = 0;
    for (const f of file.faculties) {
      for (const s of f.specializations) {
        if (!s.plan) continue;
        const specId = specIds.get(`${f.slug}/${s.slug}`)!;
        // New students get the new plan; students already on an older plan keep it.
        await tx.update(schema.academicPlans).set({ isActive: false }).where(eq(schema.academicPlans.specializationId, specId));
        const [p] = await tx
          .insert(schema.academicPlans)
          .values({ specializationId: specId, nameAr: s.plan.nameAr, nameEn: s.plan.nameEn, version: s.plan.version, isActive: true, isDemo: false, sourceNote: note })
          .returning();
        await tx.insert(schema.planCourses).values(
          s.plan.courses.map((pc, i) => ({
            planId: p.id,
            courseId: courseIds.get(pc.code)!,
            requirementType: pc.requirement,
            recommendedYear: pc.year ?? null,
            recommendedSemester: pc.semester ?? null,
            sortOrder: i,
          })),
        );
        planCount++;
      }
    }

    const result = { courses: file.courses.length, prerequisiteGroups: groups, plans: planCount };
    await tx.insert(schema.auditLogs).values({
      actorId: null,
      action: "academic.import",
      targetType: "university",
      targetId: u.id,
      metadata: { source: note, file: path, sha256: createHash("sha256").update(raw).digest("hex"), ...result },
    });
    return result;
  });

  console.log(`\n✓ imported: ${counts.courses} courses, ${counts.prerequisiteGroups} prerequisite groups, ${counts.plans} plan(s). Recorded in the audit log.`);
  process.exit(0);
}

main().catch((e) => {
  console.error("✗ import failed, nothing was changed:", e instanceof Error ? e.message : e);
  process.exit(1);
});
