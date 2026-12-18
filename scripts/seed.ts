/**
 * Seeds an EMPTY database with the DEMO academic structure, demo materials
 * (indexed for RAG), demo practice questions and accounts.
 * Run: npm run db:seed   (requires migrations; see README)
 */
import "./load-env";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { auth } from "@/lib/auth";
import { createMaterial, setMaterialStatus } from "@/lib/materials/service";
import { demoCourses, demoPlans, demoSchedule } from "./demo/academic";
import {
  accountingTxt,
  hospitalitySlides,
  makeDocx,
  makePdf,
  makePptx,
  managementCh1Pages,
  managementCh2Pages,
  marketingSections,
} from "./demo/content";
import type { Citation } from "@/db/schema";

async function createUser(opts: {
  email: string;
  password: string;
  name: string;
  username?: string;
  role: "student" | "professor" | "admin";
  locale: "ar" | "en";
  demo: boolean;
}) {
  const res = await auth.api.signUpEmail({
    body: { email: opts.email, password: opts.password, name: opts.name, ...(opts.username ? { username: opts.username } : {}) },
  });
  await db
    .update(schema.user)
    .set({ role: opts.role, locale: opts.locale, emailVerified: true, onboardingCompleted: true, isDemoAccount: opts.demo })
    .where(eq(schema.user.id, res.user.id));
  return res.user.id;
}

async function main() {
  const existing = await db.query.universities.findFirst();
  if (existing) {
    console.log("Database already seeded — skipping. Use `npm run db:reset` to start over.");
    process.exit(0);
  }

  // ── Academic structure ────────────────────────────────────────────────
  const [uni] = await db
    .insert(schema.universities)
    .values({ slug: "hashemite-university", nameEn: "The Hashemite University", nameAr: "الجامعة الهاشمية", isDemo: false })
    .returning();
  const [faculty] = await db
    .insert(schema.faculties)
    .values({ universityId: uni.id, slug: "business", nameEn: "Faculty of Business", nameAr: "كلية الأعمال", isDemo: true })
    .returning();

  const courseIds = new Map<string, string>();
  for (const c of demoCourses) {
    const [row] = await db
      .insert(schema.courses)
      .values({
        universityId: uni.id,
        facultyId: faculty.id,
        code: c.code,
        nameEn: c.nameEn,
        nameAr: c.nameAr,
        descriptionEn: c.descEn,
        descriptionAr: c.descAr,
        creditHours: c.credits,
        category: c.category,
        level: c.level,
        isDemo: true,
      })
      .returning();
    courseIds.set(c.code, row.id);
  }
  for (const c of demoCourses) {
    for (const g of c.prereqs ?? []) {
      const [group] = await db
        .insert(schema.prerequisiteGroups)
        .values({ courseId: courseIds.get(c.code)!, kind: "prerequisite", minRequired: g.min ?? 1 })
        .returning();
      await db.insert(schema.prerequisiteItems).values(g.ids.map((id) => ({ groupId: group.id, requiredCourseId: courseIds.get(id)! })));
    }
    for (const ids of c.coreqs ?? []) {
      const [group] = await db
        .insert(schema.prerequisiteGroups)
        .values({ courseId: courseIds.get(c.code)!, kind: "corequisite", minRequired: 1 })
        .returning();
      await db.insert(schema.prerequisiteItems).values(ids.map((id) => ({ groupId: group.id, requiredCourseId: courseIds.get(id)! })));
    }
  }

  const planIds = new Map<string, string>();
  for (const p of demoPlans) {
    const [spec] = await db
      .insert(schema.specializations)
      .values({ facultyId: faculty.id, slug: p.slug, nameEn: p.nameEn, nameAr: p.nameAr, isDemo: true })
      .returning();
    const [plan] = await db
      .insert(schema.academicPlans)
      .values({
        specializationId: spec.id,
        nameEn: `${p.nameEn} — Demo study plan`,
        nameAr: `${p.nameAr} — خطة دراسية تجريبية`,
        version: "demo-1",
        isDemo: true,
        sourceNote: "DEMO data created for UNYDE V1 testing. Not an official Hashemite University plan.",
      })
      .returning();
    planIds.set(p.slug, plan.id);
    await db.insert(schema.planCourses).values(
      p.courses.map((code, i) => {
        const level = demoCourses.find((c) => c.code === code)!.level;
        const s = demoSchedule(level, i);
        return {
          planId: plan.id,
          courseId: courseIds.get(code)!,
          requirementType: p.electives.includes(code) ? ("elective" as const) : ("compulsory" as const),
          recommendedYear: s.year,
          recommendedSemester: s.semester,
          sortOrder: i,
        };
      }),
    );
  }

  await db.insert(schema.platformSettings).values([
    { key: "ai_daily_limit", value: Number(process.env.AI_DAILY_LIMIT ?? 50) },
  ]);

  // ── Accounts ──────────────────────────────────────────────────────────
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must be set to seed.");
  const adminId = await createUser({ email: adminEmail, password: adminPassword, name: "UNYDE Admin", role: "admin", locale: "ar", demo: false });
  console.log(`✓ admin account: ${adminEmail}`);

  let professorId: string | null = null;
  if (process.env.SEED_DEMO_ACCOUNTS === "true") {
    const studentId = await createUser({
      email: "student.demo@unyde.local",
      password: "Demo-Student-2026",
      name: "طالب تجريبي",
      username: "2026001",
      role: "student",
      locale: "ar",
      demo: true,
    });
    await db.insert(schema.studentProfiles).values({
      userId: studentId,
      universityId: uni.id,
      facultyId: faculty.id,
      specializationId: (await db.query.academicPlans.findFirst({ where: eq(schema.academicPlans.id, planIds.get("business-administration")!) }))!.specializationId,
      planId: planIds.get("business-administration")!,
      academicYear: 2,
    });
    await db.insert(schema.studentCourses).values(
      ["DEMO-U101", "DEMO-U102", "DEMO-U103", "DEMO-F101", "DEMO-F102"].map((code) => ({
        userId: studentId,
        courseId: courseIds.get(code)!,
        status: "completed" as const,
      })),
    );

    professorId = await createUser({
      email: "prof.demo@unyde.local",
      password: "Demo-Prof-2026",
      name: "Dr. Demo Professor",
      role: "professor",
      locale: "en",
      demo: true,
    });
    await db.insert(schema.professorProfiles).values({
      userId: professorId,
      title: "Assistant Professor (demo)",
      department: "Business Administration",
      universityId: uni.id,
      facultyId: faculty.id,
      verificationStatus: "verified",
      reviewedBy: adminId,
      reviewedAt: new Date(),
    });
    await db.insert(schema.courseClaims).values({
      professorId,
      courseId: courseIds.get("DEMO-F101")!,
      status: "approved",
      evidence: "Demo seed: teaching assignment (demo).",
      reviewedBy: adminId,
      reviewedAt: new Date(),
    });
    console.log("✓ demo accounts: student 2026001 / Demo-Student-2026, professor prof.demo@unyde.local / Demo-Prof-2026");
  }

  // ── Demo materials (approved + indexed for RAG) ───────────────────────
  console.log("… generating and indexing demo materials (first run downloads the embedding model)");
  const uploader = professorId ?? adminId;
  const mats: Record<string, string> = {};
  const add = async (key: string, code: string, filename: string, data: Buffer, meta: Partial<Parameters<typeof createMaterial>[0]>) => {
    const m = await createMaterial({
      courseId: courseIds.get(code)!,
      uploaderId: uploader,
      filename,
      data,
      title: meta.title!,
      kind: meta.kind ?? "lecture",
      chapter: meta.chapter ?? null,
      lectureNumber: meta.lectureNumber ?? null,
      semesterLabel: meta.semesterLabel ?? null,
      visibility: "shared",
      rightsDeclaration: true,
      isDemo: true,
      description: "DEMO material written for UNYDE testing — not official course content.",
    });
    await setMaterialStatus(m.id, "approved", adminId, "Demo seed");
    mats[key] = m.id;
  };
  await add("mgmt1", "DEMO-F101", "management-ch1-demo.pdf", await makePdf(managementCh1Pages), { title: "Chapter 1 — Introduction to Management (Demo)", chapter: 1, lectureNumber: 1 });
  await add("mgmt2", "DEMO-F101", "management-ch2-demo.pdf", await makePdf(managementCh2Pages), { title: "Chapter 2 — Planning (Demo)", chapter: 2, lectureNumber: 2 });
  await add("hosp", "DEMO-HM201", "hospitality-intro-demo.pptx", await makePptx(hospitalitySlides), { title: "Introduction to Hospitality — Lecture Slides (Demo)", kind: "slides", chapter: 1 });
  await add("mkt", "DEMO-BA202", "marketing-units-demo.docx", await makeDocx(marketingSections), { title: "Marketing Units 1–3 (Demo)", chapter: 1 });
  await add("acct", "DEMO-F102", "accounting-equation-demo.txt", Buffer.from(accountingTxt), { title: "The Accounting Equation (Demo notes)", chapter: 1 });

  // ── Demo practice questions with real citations ───────────────────────
  const cite = async (materialKey: string, page: number): Promise<Citation[]> => {
    const materialId = mats[materialKey];
    const chunk = await db.query.documentChunks.findFirst({
      where: and(eq(schema.documentChunks.materialId, materialId), eq(schema.documentChunks.pageNumber, page)),
    });
    const material = await db.query.materials.findFirst({ where: eq(schema.materials.id, materialId) });
    if (!chunk || !material) return [];
    return [{
      chunkId: chunk.id,
      materialId,
      materialTitle: material.title,
      pageNumber: page,
      locationUnit: chunk.locationUnit as Citation["locationUnit"],
      quote: chunk.content.slice(0, 220),
    }];
  };

  type Q = { code: string; mat: string; page: number; chapter: number; type: "mcq" | "true_false" | "short"; difficulty: "easy" | "medium" | "hard"; prompt: string; options?: string[]; answer: string; explanation: string };
  const questions: Q[] = [
    { code: "DEMO-F101", mat: "mgmt1", page: 1, chapter: 1, type: "mcq", difficulty: "easy", prompt: "Which term means \"doing things right\" — getting the most output from the least input?", options: ["Effectiveness", "Efficiency", "Leadership", "Controlling"], answer: "1", explanation: "Efficiency means doing things right: getting the most output from the least amount of input." },
    { code: "DEMO-F101", mat: "mgmt1", page: 2, chapter: 1, type: "mcq", difficulty: "easy", prompt: "Which management function involves monitoring activities and correcting significant deviations?", options: ["Planning", "Organizing", "Leading", "Controlling"], answer: "3", explanation: "Controlling is monitoring activities to ensure they are accomplished as planned and correcting significant deviations." },
    { code: "DEMO-F101", mat: "mgmt1", page: 3, chapter: 1, type: "true_false", difficulty: "medium", prompt: "According to Mintzberg, \"negotiator\" is an informational role.", answer: "false", explanation: "Negotiator is one of the decisional roles, together with entrepreneur, disturbance handler and resource allocator." },
    { code: "DEMO-F101", mat: "mgmt1", page: 4, chapter: 1, type: "mcq", difficulty: "medium", prompt: "Which skill is most important for top managers according to Katz?", options: ["Technical skills", "Human skills", "Conceptual skills", "Computer skills"], answer: "2", explanation: "Conceptual skills — thinking about abstract and complex situations — matter most for top managers." },
    { code: "DEMO-F101", mat: "mgmt2", page: 2, chapter: 2, type: "true_false", difficulty: "easy", prompt: "Operational plans usually cover short periods such as a month or a quarter.", answer: "true", explanation: "Operational plans encompass a particular operational area and cover short periods such as a month or a quarter." },
    { code: "DEMO-F101", mat: "mgmt2", page: 3, chapter: 2, type: "short", difficulty: "medium", prompt: "What does the \"T\" in SMART goals stand for?", answer: "Time-bound", explanation: "SMART goals are Specific, Measurable, Achievable, Relevant and Time-bound." },
    { code: "DEMO-HM201", mat: "hosp", page: 5, chapter: 1, type: "mcq", difficulty: "medium", prompt: "A hotel sold 80 of its 100 available rooms with room revenue of 8,000. What is the RevPAR?", options: ["80", "100", "64", "8,000"], answer: "0", explanation: "RevPAR = room revenue ÷ rooms available = 8,000 ÷ 100 = 80." },
    { code: "DEMO-HM201", mat: "hosp", page: 5, chapter: 1, type: "true_false", difficulty: "easy", prompt: "ADR is calculated as room revenue divided by rooms available.", answer: "false", explanation: "ADR = room revenue ÷ rooms SOLD. Dividing by rooms available gives RevPAR." },
    { code: "DEMO-HM201", mat: "hosp", page: 6, chapter: 1, type: "mcq", difficulty: "easy", prompt: "In which stage of the guest cycle does registration and room assignment happen?", options: ["Pre-arrival", "Arrival", "Occupancy", "Departure"], answer: "1", explanation: "Arrival: registration and room assignment at the front desk." },
    { code: "DEMO-HM201", mat: "hosp", page: 4, chapter: 1, type: "mcq", difficulty: "medium", prompt: "Which department belongs to the rooms division?", options: ["Banquets", "Housekeeping", "Accounting", "Engineering"], answer: "1", explanation: "The rooms division includes the front office, reservations, housekeeping and uniformed services." },
  ];
  for (const q of questions) {
    await db.insert(schema.practiceQuestions).values({
      courseId: courseIds.get(q.code)!,
      materialId: mats[q.mat],
      chapter: q.chapter,
      type: q.type,
      difficulty: q.difficulty,
      language: "en",
      prompt: q.prompt,
      options: q.options ?? null,
      correctAnswer: q.answer,
      explanation: q.explanation,
      citations: await cite(q.mat, q.page),
      source: "demo",
      sourceLabel: "Demo question",
      status: "approved",
      createdBy: adminId,
    });
  }

  console.log("✓ seed complete");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
