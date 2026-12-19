/**
 * Remove DEMO data once official data is in place.
 *
 *   npm run data:remove-demo            # shows what would be removed, changes nothing
 *   npm run data:remove-demo -- --apply # removes it
 *
 * Removes: demo accounts, demo materials (and their files), demo courses,
 * demo plans, demo specializations, demo faculties and demo universities.
 * Real students on a demo plan are moved to the active official plan of the
 * same specialization when there is one; otherwise they are asked to choose
 * their program again. Their progress in demo courses is removed with those
 * courses, because demo courses are not real.
 */
import "../load-env";
import { and, eq, inArray, isNotNull, ne, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { deleteFile } from "@/lib/storage";

const ids = <T extends { id: string }>(rows: T[]) => rows.map((r) => r.id);

async function main() {
  const apply = process.argv.includes("--apply");
  const s = schema;

  const demoUsers = await db.select({ id: s.user.id }).from(s.user).where(eq(s.user.isDemoAccount, true));
  const demoCourses = await db.select({ id: s.courses.id, code: s.courses.code }).from(s.courses).where(eq(s.courses.isDemo, true));
  const demoPlans = await db.select({ id: s.academicPlans.id }).from(s.academicPlans).where(eq(s.academicPlans.isDemo, true));
  const demoSpecs = await db.select({ id: s.specializations.id }).from(s.specializations).where(eq(s.specializations.isDemo, true));
  const demoFaculties = await db.select({ id: s.faculties.id }).from(s.faculties).where(eq(s.faculties.isDemo, true));
  const demoUnis = await db.select({ id: s.universities.id }).from(s.universities).where(eq(s.universities.isDemo, true));
  const userIds = ids(demoUsers);
  const courseIds = ids(demoCourses);
  const planIds = ids(demoPlans);

  const matConds = [eq(s.materials.isDemo, true)];
  if (courseIds.length) matConds.push(inArray(s.materials.courseId, courseIds));
  if (userIds.length) matConds.push(inArray(s.materials.uploaderId, userIds));
  const mats = await db.select({ id: s.materials.id, storageKey: s.materials.storageKey }).from(s.materials).where(or(...matConds));

  // A demo course used by an official plan would leave that plan broken.
  const blocking = courseIds.length
    ? await db
        .select({ code: s.courses.code })
        .from(s.planCourses)
        .innerJoin(s.academicPlans, eq(s.academicPlans.id, s.planCourses.planId))
        .innerJoin(s.courses, eq(s.courses.id, s.planCourses.courseId))
        .where(and(inArray(s.planCourses.courseId, courseIds), eq(s.academicPlans.isDemo, false)))
    : [];
  const officialPlans = await db.select({ id: s.academicPlans.id }).from(s.academicPlans).where(and(eq(s.academicPlans.isDemo, false), eq(s.academicPlans.isActive, true)));

  const realOnDemoPlan = planIds.length
    ? await db
        .select({ userId: s.studentProfiles.userId })
        .from(s.studentProfiles)
        .innerJoin(s.user, eq(s.user.id, s.studentProfiles.userId))
        .where(and(inArray(s.studentProfiles.planId, planIds), eq(s.user.isDemoAccount, false)))
    : [];

  console.log("Demo data found:");
  console.log(`  demo accounts: ${demoUsers.length}`);
  console.log(`  materials (demo, on demo courses, or uploaded by demo accounts): ${mats.length}`);
  console.log(`  courses: ${demoCourses.length}, plans: ${demoPlans.length}, specializations: ${demoSpecs.length}, faculties: ${demoFaculties.length}, universities: ${demoUnis.length}`);
  console.log(`  real students on a demo plan: ${realOnDemoPlan.length}`);

  if (blocking.length) {
    console.error(`\n✗ Official plans still use demo courses: ${[...new Set(blocking.map((b) => b.code))].join(", ")}. Replace them first. Nothing was changed.`);
    process.exit(1);
  }
  if (officialPlans.length === 0) {
    console.error("\n✗ There is no active official plan yet. Import official data first (npm run data:import), so students are not left without a plan. Nothing was changed.");
    process.exit(1);
  }
  if (!apply) {
    console.log("\nCheck only: nothing was changed. Run again with --apply to remove it.");
    process.exit(0);
  }

  const transcriptKeys = userIds.length
    ? (await db.select({ k: s.transcriptSubmissions.storageKey }).from(s.transcriptSubmissions).where(and(inArray(s.transcriptSubmissions.userId, userIds), isNotNull(s.transcriptSubmissions.storageKey)))).map((r) => r.k!)
    : [];

  let moved = 0;
  let reset = 0;
  await db.transaction(async (tx) => {
    // Real students on demo plans: move to the official plan of their specialization, or ask them to choose again.
    for (const { userId } of realOnDemoPlan) {
      const [p] = await tx.select({ specializationId: s.studentProfiles.specializationId }).from(s.studentProfiles).where(eq(s.studentProfiles.userId, userId));
      const target = p?.specializationId
        ? await tx.query.academicPlans.findFirst({
            where: and(eq(s.academicPlans.specializationId, p.specializationId), eq(s.academicPlans.isActive, true), eq(s.academicPlans.isDemo, false)),
          })
        : undefined;
      if (target) {
        await tx.update(s.studentProfiles).set({ planId: target.id }).where(eq(s.studentProfiles.userId, userId));
        moved++;
      } else {
        await tx.update(s.studentProfiles).set({ planId: null, specializationId: null, facultyId: null }).where(eq(s.studentProfiles.userId, userId));
        await tx.update(s.user).set({ onboardingCompleted: false }).where(eq(s.user.id, userId));
        reset++;
      }
    }

    if (mats.length) await tx.delete(s.materials).where(inArray(s.materials.id, ids(mats)));
    if (userIds.length) await tx.delete(s.user).where(inArray(s.user.id, userIds));
    if (planIds.length) {
      await tx.update(s.studentProfiles).set({ planId: null }).where(inArray(s.studentProfiles.planId, planIds));
      await tx.delete(s.academicPlans).where(inArray(s.academicPlans.id, planIds));
    }
    if (courseIds.length) {
      await tx.delete(s.planCourses).where(inArray(s.planCourses.courseId, courseIds));
      await tx.delete(s.courses).where(inArray(s.courses.id, courseIds));
    }

    // Structure that is still demo and no longer holds any official plan or course.
    const specIds = ids(demoSpecs);
    if (specIds.length) {
      const stillUsed = new Set(
        (await tx.select({ id: s.academicPlans.specializationId }).from(s.academicPlans).where(inArray(s.academicPlans.specializationId, specIds))).map((r) => r.id),
      );
      const gone = specIds.filter((x) => !stillUsed.has(x));
      if (gone.length) {
        await tx.update(s.studentProfiles).set({ specializationId: null }).where(inArray(s.studentProfiles.specializationId, gone));
        await tx.delete(s.specializations).where(inArray(s.specializations.id, gone));
      }
    }
    for (const f of ids(demoFaculties)) {
      const [{ n }] = await tx.select({ n: sql<number>`count(*)::int` }).from(s.specializations).where(eq(s.specializations.facultyId, f));
      if (n > 0) continue;
      await tx.update(s.courses).set({ facultyId: null }).where(eq(s.courses.facultyId, f));
      await tx.update(s.studentProfiles).set({ facultyId: null }).where(eq(s.studentProfiles.facultyId, f));
      await tx.update(s.professorProfiles).set({ facultyId: null }).where(eq(s.professorProfiles.facultyId, f));
      await tx.delete(s.faculties).where(eq(s.faculties.id, f));
    }
    for (const u of ids(demoUnis)) {
      const [{ n }] = await tx.select({ n: sql<number>`count(*)::int` }).from(s.faculties).where(eq(s.faculties.universityId, u));
      const [{ c }] = await tx.select({ c: sql<number>`count(*)::int` }).from(s.courses).where(eq(s.courses.universityId, u));
      if (n > 0 || c > 0) continue;
      await tx.update(s.studentProfiles).set({ universityId: null }).where(eq(s.studentProfiles.universityId, u));
      await tx.update(s.professorProfiles).set({ universityId: null }).where(eq(s.professorProfiles.universityId, u));
      await tx.delete(s.universities).where(and(eq(s.universities.id, u), ne(s.universities.isDemo, false)));
    }

    await tx.insert(s.auditLogs).values({
      actorId: null,
      action: "academic.remove_demo",
      metadata: { accounts: userIds.length, materials: mats.length, courses: courseIds.length, plans: planIds.length, studentsMoved: moved, studentsAskedToChooseAgain: reset },
    });
  });

  // Files go after the database commit, so a failure here never leaves rows pointing at missing files.
  let fileErrors = 0;
  for (const key of [...mats.map((m) => m.storageKey), ...transcriptKeys]) {
    try {
      await deleteFile(key);
    } catch {
      fileErrors++;
    }
  }
  console.log(`\n✓ demo data removed. Students moved to an official plan: ${moved}; asked to choose their program again: ${reset}.`);
  if (fileErrors) console.log(`  ${fileErrors} file(s) could not be deleted from storage; remove them by hand.`);
  process.exit(0);
}

main().catch((e) => {
  console.error("✗ removal failed, nothing was changed:", e instanceof Error ? e.message : e);
  process.exit(1);
});
