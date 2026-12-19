/**
 * The official-data importer and the demo-data removal script, run as the
 * admin would run them, against their own database (unyde_data_test) so the
 * other integration tests keep their demo data.
 */
import { execSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.DATA_TEST_DATABASE_URL ?? "postgres://unyde:unyde_dev@localhost:5432/unyde_data_test";
const dir = mkdtempSync(join(tmpdir(), "unyde-data-"));
const storage = join(dir, "storage");
const env = { ...process.env, DATABASE_URL: url, ENV_FILE: "/dev/null", STORAGE_DIR: storage, ANTHROPIC_API_KEY: "", SMTP_URL: "" };
const sql = postgres(url, { max: 1, onnotice: () => {} });
const files = (): string[] => (existsSync(storage) ? readdirSync(storage, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => d.name) : []);
const sample = JSON.parse(readFileSync("tests/fixtures/official-sample.json", "utf8"));

function run(script: "import" | "remove-demo", ...args: string[]) {
  const r = spawnSync("npx", ["tsx", "--conditions=react-server", `scripts/data/${script}.ts`, ...args], { env, encoding: "utf8" });
  return { code: r.status, out: r.stdout + r.stderr };
}
function file(name: string, data: unknown) {
  const p = join(dir, name);
  writeFileSync(p, JSON.stringify(data));
  return p;
}
const count = async (q: string) => Number((await sql.unsafe(q))[0].n);

beforeAll(() => {
  if (!/_test\b/.test(url)) throw new Error(`Refusing to reset a non-test database: ${url}`);
  execSync("npx tsx scripts/reset.ts && npx tsx scripts/migrate.ts && npx tsx --conditions=react-server scripts/seed.ts", {
    env: { ...env, SEED_DEMO_ACCOUNTS: "true", ADMIN_EMAIL: "admin@unyde.local", ADMIN_PASSWORD: "Admin-Test-Pass-2026" },
    stdio: "ignore",
  });
}, 180_000);
afterAll(() => sql.end());

describe("official data import", () => {
  it("refuses the template, which still has placeholders", () => {
    const r = run("import", "data/official-plan.template.json", "--apply");
    expect(r.code).toBe(1);
    expect(r.out).toContain("REPLACE-ME");
  });

  it("refuses a file without a source note, and changes nothing", async () => {
    const before = await count("select count(*) n from courses");
    const { source: _s, ...noSource } = sample;
    void _s;
    const r = run("import", file("nosource.json", noSource), "--apply");
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/source/);
    expect(await count("select count(*) n from courses")).toBe(before);
  });

  it("refuses unknown courses, cycles, impossible groups and DEMO- codes", () => {
    const bad = structuredClone(sample);
    bad.courses[0].prerequisites = [{ anyOf: ["TEST-301"] }]; // 101 → 301 → 101
    bad.courses[1].prerequisites = [{ anyOf: ["NOPE-999"] }];
    bad.courses[2].corequisites = [{ anyOf: ["TEST-101"], min: 2 }];
    bad.courses.push({ code: "DEMO-X1", nameAr: "تجربة", nameEn: "Demo", creditHours: 3, category: "major" });
    const r = run("import", file("bad.json", bad), "--apply");
    expect(r.code).toBe(1);
    expect(r.out).toContain("prerequisite cycle");
    expect(r.out).toContain("NOPE-999");
    expect(r.out).toContain("needs 2 of only 1");
    expect(r.out).toContain("DEMO- codes are reserved");
  });

  it("checks without writing unless --apply is given", async () => {
    const r = run("import", "tests/fixtures/official-sample.json");
    expect(r.code).toBe(0);
    expect(r.out).toContain("nothing was changed");
    expect(await count("select count(*) n from courses where code like 'TEST-%'")).toBe(0);
  });

  it("demo removal refuses while there is no official plan", () => {
    const r = run("remove-demo", "--apply");
    expect(r.code).toBe(1);
    expect(r.out).toContain("no active official plan");
  });

  it("imports verified courses, prerequisites and an active plan with its source", async () => {
    const r = run("import", "tests/fixtures/official-sample.json", "--apply");
    expect(r.code, r.out).toBe(0);
    expect(await count("select count(*) n from courses where code like 'TEST-%' and is_demo = false")).toBe(4);
    const [plan] = await sql`select p.* from academic_plans p join specializations s on s.id = p.specialization_id
      where s.slug = 'business-administration' and p.is_active`;
    expect(plan.version).toBe("test-1");
    expect(plan.is_demo).toBe(false);
    expect(plan.source_note).toContain("TEST FIXTURE ONLY");
    // the demo plan of the same specialization is no longer offered to new students
    expect(await count(`select count(*) n from academic_plans p join specializations s on s.id = p.specialization_id
      where s.slug = 'business-administration' and p.is_demo and p.is_active`)).toBe(0);
    // TEST-201 needs 101 AND 102 (two groups); TEST-301 needs 101 OR 201, with 102 as co-requisite
    const groups = await sql`select c.code, g.kind, g.min_required, array_agg(r.code order by r.code) req
      from prerequisite_groups g join courses c on c.id = g.course_id
      join prerequisite_items i on i.group_id = g.id join courses r on r.id = i.required_course_id
      where c.code like 'TEST-%' group by c.code, g.id, g.kind, g.min_required order by c.code, g.kind, req`;
    expect(groups.map((g) => `${g.code} ${g.kind} ${g.min_required} ${g.req.join("|")}`)).toEqual([
      "TEST-201 prerequisite 1 TEST-101",
      "TEST-201 prerequisite 1 TEST-102",
      "TEST-301 prerequisite 1 TEST-101|TEST-201",
      "TEST-301 corequisite 1 TEST-102",
    ]);
    const [audit] = await sql`select metadata from audit_logs where action = 'academic.import'`;
    expect(audit.metadata.source).toContain("TEST FIXTURE ONLY");
    expect(audit.metadata.sha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it("never overwrites an existing plan version", () => {
    const r = run("import", "tests/fixtures/official-sample.json", "--apply");
    expect(r.code).toBe(1);
    expect(r.out).toContain('version "test-1" already exists');
  });
});

describe("demo data removal", () => {
  it("removes demo data, moves real students to the official plan and asks others to choose again", async () => {
    // Treat the seeded student as a real student on the demo Business Administration plan,
    // and put a second real student on the demo Hotel Management plan (no official plan yet).
    await sql`update "user" set is_demo_account = false where username = '2026001'`;
    const [hm] = await sql`select p.id, p.specialization_id from academic_plans p join specializations s on s.id = p.specialization_id where s.slug = 'hotel-management'`;
    const [other] = await sql`select u.id from "user" u where u.role = 'admin' limit 1`;
    await sql`insert into student_profiles (user_id, specialization_id, plan_id) values (${other.id}, ${hm.specialization_id}, ${hm.id})
      on conflict (user_id) do update set specialization_id = excluded.specialization_id, plan_id = excluded.plan_id`;

    const check = run("remove-demo");
    expect(check.code).toBe(0);
    expect(check.out).toContain("nothing was changed");
    expect(await count("select count(*) n from courses where is_demo")).toBeGreaterThan(0);

    expect(files().length).toBeGreaterThan(0);
    const r = run("remove-demo", "--apply");
    expect(r.code, r.out).toBe(0);
    expect(files()).toEqual([]);
    for (const t of ["courses", "academic_plans", "specializations", "faculties", "universities", "materials"]) {
      expect(await count(`select count(*) n from ${t} where is_demo`), t).toBe(0);
    }
    expect(await count(`select count(*) n from "user" where is_demo_account`)).toBe(0);
    expect(await count("select count(*) n from document_chunks")).toBe(0);
    const [student] = await sql`select sp.plan_id, p.version from student_profiles sp join "user" u on u.id = sp.user_id
      left join academic_plans p on p.id = sp.plan_id where u.username = '2026001'`;
    expect(student.version).toBe("test-1");
    const [moved] = await sql`select sp.plan_id, u.onboarding_completed from student_profiles sp join "user" u on u.id = sp.user_id where u.id = ${other.id}`;
    expect(moved.plan_id).toBeNull();
    expect(moved.onboarding_completed).toBe(false);
    // official data survives
    expect(await count("select count(*) n from courses where code like 'TEST-%'")).toBe(4);
    expect(await count("select count(*) n from faculties where slug = 'business'")).toBe(1);
  });
});
