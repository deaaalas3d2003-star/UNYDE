import Link from "next/link";
import { asc, eq, sql } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { findPrerequisiteCycle } from "@/lib/academic/engine";
import { loadPrereqGroups } from "@/lib/academic/queries";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, PageHeader } from "@/components/ui/misc";
import { pickName } from "@/lib/utils";

export async function generateMetadata() {
  const t = await getTranslations("admin.academic");
  return { title: t("title") };
}

export default async function AcademicAdmin() {
  await requireUser({ roles: ["admin"] });
  const t = await getTranslations("admin.academic");
  const tc = await getTranslations("common");
  const ts = await getTranslations("student");
  const locale = await getLocale();
  const plans = await db
    .select({
      id: schema.academicPlans.id,
      nameAr: schema.academicPlans.nameAr,
      nameEn: schema.academicPlans.nameEn,
      version: schema.academicPlans.version,
      isDemo: schema.academicPlans.isDemo,
      n: sql<number>`(SELECT count(*)::int FROM plan_courses pc WHERE pc.plan_id = ${schema.academicPlans.id})`,
    })
    .from(schema.academicPlans);
  const courses = await db.select().from(schema.courses).orderBy(asc(schema.courses.code));
  const groups = await loadPrereqGroups(courses.map((c) => c.id));
  const cycle = findPrerequisiteCycle(groups);
  const codeOf = new Map(courses.map((c) => [c.id, c.code]));

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("subtitle")} />
      <Card>
        <CardHeader><CardTitle>{t("cycleCheck")}</CardTitle></CardHeader>
        <CardContent>
          {cycle ? (
            <Alert tone="danger">{t("cycleFound", { path: cycle.map((id) => codeOf.get(id) ?? id).join(" → ") })}</Alert>
          ) : (
            <p className="flex items-center gap-2 text-sm text-success"><CheckCircle2 className="size-4" aria-hidden />{t("noCycles")}</p>
          )}
        </CardContent>
      </Card>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-muted">{t("plans")}</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {plans.map((p) => (
            <li key={p.id} className="rounded-lg border border-border bg-surface p-3 text-sm">
              <p className="font-medium">{pickName(p, locale)} <span className="text-muted" dir="ltr">({p.version})</span></p>
              <p className="text-muted">{t("courseCount", { count: p.n })}</p>
              {p.isDemo ? <Badge tone="warning">{tc("demo.badge")}</Badge> : <Badge tone="success">{t("verified")}</Badge>}
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-muted">{t("courses")} ({courses.length})</h2>
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-xs text-muted">
              <tr>
                <th className="px-3 py-2 text-start font-medium">{t("code")}</th>
                <th className="px-3 py-2 text-start font-medium">{locale === "ar" ? t("nameAr") : t("nameEn")}</th>
                <th className="px-3 py-2 text-start font-medium">{t("credits")}</th>
                <th className="px-3 py-2 text-start font-medium">{t("category")}</th>
                <th className="px-3 py-2 text-start font-medium">{t("prereqs")}</th>
                <th className="px-3 py-2 text-start font-medium">{t("dataStatus")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {courses.map((c) => {
                const g = groups.filter((x) => x.courseId === c.id);
                return (
                  <tr key={c.id} className="hover:bg-surface-2/60">
                    <td className="px-3 py-2"><Link href={`/admin/academic/${c.id}`} className="font-mono text-primary hover:underline" dir="ltr">{c.code}</Link></td>
                    <td className="px-3 py-2">{pickName(c, locale)}</td>
                    <td className="px-3 py-2">{c.creditHours}</td>
                    <td className="px-3 py-2">{ts(`category.${c.category}`)}</td>
                    <td className="px-3 py-2 font-mono text-xs" dir="ltr">{g.map((x) => `${x.kind === "corequisite" ? "co:" : ""}${x.courseIds.map((id) => codeOf.get(id)).join(x.minRequired < x.courseIds.length ? " | " : " + ")}`).join("; ") || "—"}</td>
                    <td className="px-3 py-2">{c.isDemo ? <Badge tone="warning">{tc("demo.badge")}</Badge> : <Badge tone="success">{t("verified")}</Badge>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
