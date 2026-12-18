import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import type { CurrentUser } from "@/lib/session";
import { getStudentProfile } from "@/lib/academic/queries";

export type CourseHit = { id: string; code: string; nameAr: string; nameEn: string; creditHours: number };
export type MaterialHit = {
  materialId: string;
  courseId: string;
  courseCode: string;
  title: string;
  pageNumber: number;
  locationUnit: "page" | "slide" | "section";
  snippet: string;
};

/** Escape LIKE wildcards in user input. */
const likeEscape = (s: string) => s.replace(/[\\%_]/g, (m) => `\\${m}`);

/**
 * Scoped search. A user only ever sees courses they can open, and only
 * APPROVED + SHARED materials (plus their own uploads) of those courses.
 */
export async function search(user: CurrentUser, rawQuery: string) {
  const q = rawQuery.trim().slice(0, 100);
  if (q.length < 2) return { courses: [] as CourseHit[], materials: [] as MaterialHit[] };
  const pattern = `%${likeEscape(q)}%`;

  let scope = sql`TRUE`;
  if (user.role === "student") {
    const profile = await getStudentProfile(user.id);
    if (!profile?.planId) return { courses: [], materials: [] };
    scope = sql`c.id IN (SELECT course_id FROM plan_courses WHERE plan_id = ${profile.planId})`;
  } else if (user.role === "professor") {
    scope = sql`c.id IN (SELECT cc.course_id FROM course_claims cc JOIN professor_profiles pp ON pp.user_id = cc.professor_id
                         WHERE cc.professor_id = ${user.id} AND cc.status = 'approved' AND pp.verification_status = 'verified')`;
  }

  const courses = (await db.execute(sql`
    SELECT c.id, c.code, c.name_ar AS "nameAr", c.name_en AS "nameEn", c.credit_hours AS "creditHours"
    FROM courses c
    WHERE ${scope}
      AND (c.code ILIKE ${pattern} OR c.name_ar ILIKE ${pattern} OR c.name_en ILIKE ${pattern}
           OR similarity(c.name_en, ${q}) > 0.3 OR similarity(c.name_ar, ${q}) > 0.3)
    ORDER BY (c.code ILIKE ${pattern}) DESC, greatest(similarity(c.name_en, ${q}), similarity(c.name_ar, ${q})) DESC
    LIMIT 20`)) as unknown as CourseHit[];

  const rows = (await db.execute(sql`
    SELECT m.id AS "materialId", c.id AS "courseId", c.code AS "courseCode", m.title,
           p.page_number AS "pageNumber", coalesce(m.location_unit, 'page') AS "locationUnit", p.text
    FROM material_pages p
    JOIN materials m ON m.id = p.material_id
    JOIN courses c ON c.id = m.course_id
    WHERE ${scope}
      AND ((m.status = 'approved' AND m.visibility = 'shared') OR (m.uploader_id = ${user.id} AND m.status <> 'removed'))
      AND (p.text ILIKE ${pattern} OR m.title ILIKE ${pattern})
    ORDER BY (m.title ILIKE ${pattern}) DESC, m.created_at DESC, p.page_number
    LIMIT 30`)) as unknown as (Omit<MaterialHit, "snippet"> & { text: string })[];

  const lower = q.toLocaleLowerCase();
  const materials: MaterialHit[] = rows.map(({ text, ...r }) => {
    const at = text.toLocaleLowerCase().indexOf(lower);
    const start = Math.max(0, at - 80);
    const snippet = at === -1 ? text.slice(0, 180) : `${start > 0 ? "…" : ""}${text.slice(start, at + q.length + 100)}…`;
    return { ...r, snippet: snippet.replace(/\s+/g, " ") };
  });
  return { courses, materials };
}
