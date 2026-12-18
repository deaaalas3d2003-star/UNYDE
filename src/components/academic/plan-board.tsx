"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { ArrowUpRight, Link2 } from "lucide-react";
import { updateCourseRecordAction } from "@/actions/academic";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { CourseState } from "@/lib/academic/engine";
import { CourseStateBadge, stateStyles } from "./course-state";

export type PlanBoardCourse = {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  creditHours: number;
  category: "university" | "faculty" | "major";
  requirementType: "compulsory" | "elective";
  year: number | null;
  semester: number | null;
  state: CourseState;
  source: "self_reported" | "verified" | null;
  missing: { min: number; ids: string[] }[];
  coreqs: string[][];
};

type Group = { courseId: string; min: number; ids: string[] };
const STATES: CourseState[] = ["completed", "in_progress", "available", "locked"];

export function PlanBoard({ courses, groups }: { courses: PlanBoardCourse[]; groups: Group[] }) {
  const t = useTranslations("student");
  const tc = useTranslations("common");
  const locale = useLocale();
  const [view, setView] = useState<"year" | "category">("year");
  const [filter, setFilter] = useState<CourseState | "all">("all");
  const [focus, setFocus] = useState<string | null>(null);
  const [selected, setSelected] = useState<PlanBoardCourse | null>(null);
  const [pending, start] = useTransition();
  const byId = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);
  const name = (c: { nameAr: string; nameEn: string }) => (locale === "ar" ? c.nameAr : c.nameEn);

  // Prerequisite relationships for highlight-on-focus.
  const related = useMemo(() => {
    if (!focus) return null;
    const prereqs = new Set(groups.filter((g) => g.courseId === focus).flatMap((g) => g.ids));
    const dependents = new Set(groups.filter((g) => g.ids.includes(focus)).map((g) => g.courseId));
    return { prereqs, dependents };
  }, [focus, groups]);

  const columns = useMemo(() => {
    if (view === "category") {
      return (["university", "faculty", "major"] as const).map((cat) => ({
        key: cat,
        title: t(`category.${cat}`),
        items: courses.filter((c) => c.category === cat),
      }));
    }
    const years = [...new Set(courses.map((c) => c.year ?? 0))].sort((a, b) => (a || 99) - (b || 99));
    return years.map((y) => ({
      key: String(y),
      title: y ? t("plan.year", { n: y }) : t("plan.unscheduled"),
      items: courses.filter((c) => (c.year ?? 0) === y).sort((a, b) => (a.semester ?? 0) - (b.semester ?? 0)),
    }));
  }, [view, courses, t]);

  const update = (course: PlanBoardCourse, status: "completed" | "in_progress" | "none") =>
    start(async () => {
      const res = await updateCourseRecordAction(course.id, status);
      if (res.ok) {
        toast.success(t("plan.updated"));
        setSelected(null);
      } else toast.error(res.error && ["cannotComplete", "hasDependents", "verifiedLocked"].includes(res.error) ? t(`plan.${res.error}`) : tc("errors.generic"));
    });

  const selectedGroups = selected ? groups.filter((g) => g.courseId === selected.id) : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-md border border-border bg-surface p-0.5" role="tablist">
          {(["year", "category"] as const).map((v) => (
            <button
              key={v}
              role="tab"
              aria-selected={view === v}
              onClick={() => setView(v)}
              className={cn("rounded px-3 py-1.5 text-sm font-medium", view === v ? "bg-primary-soft text-primary" : "text-muted hover:text-foreground")}
            >
              {v === "year" ? t("plan.viewGrid") : t("plan.viewList")}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t("plan.filter")}>
          <button onClick={() => setFilter("all")} aria-pressed={filter === "all"} className={cn("rounded-full border px-2.5 py-1 text-xs font-medium", filter === "all" ? "border-primary bg-primary-soft text-primary" : "border-border text-muted")}>
            {t("plan.all")} · {courses.length}
          </button>
          {STATES.map((s) => (
            <button key={s} onClick={() => setFilter(s)} aria-pressed={filter === s} className={cn("rounded-full border px-2.5 py-1 text-xs font-medium", filter === s ? "border-primary bg-primary-soft text-primary" : "border-border text-muted")}>
              {t(`state.${s}`)} · {courses.filter((c) => c.state === s).length}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {columns.map((col) => (
          <section key={col.key} aria-label={col.title} className="space-y-2">
            <h2 className="sticky top-14 z-10 bg-background/90 py-1 text-sm font-semibold backdrop-blur">{col.title}</h2>
            {col.items
              .filter((c) => filter === "all" || c.state === filter)
              .map((c) => {
                const isPrereq = related?.prereqs.has(c.id);
                const isDependent = related?.dependents.has(c.id);
                const dim = related && focus !== c.id && !isPrereq && !isDependent;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelected(c)}
                    onMouseEnter={() => setFocus(c.id)}
                    onMouseLeave={() => setFocus(null)}
                    onFocus={() => setFocus(c.id)}
                    onBlur={() => setFocus(null)}
                    className={cn(
                      "block w-full rounded-lg border p-3 text-start shadow-card transition-all",
                      stateStyles[c.state].ring,
                      dim && "opacity-40",
                      isPrereq && "ring-2 ring-primary",
                      isDependent && "outline-2 outline-dashed outline-offset-2 outline-accent",
                    )}
                    aria-label={`${c.code} ${name(c)} — ${t(`state.${c.state}`)}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-muted" dir="ltr">{c.code}</span>
                      <CourseStateBadge state={c.state} />
                    </div>
                    <p className="mt-1.5 text-sm font-medium leading-snug">{name(c)}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                      <span>{t("creditsShort", { count: c.creditHours })}</span>
                      {c.semester && view === "year" ? <span>· {t("plan.semester", { n: c.semester })}</span> : null}
                      {c.requirementType === "elective" ? <Badge tone="outline">{t("requirement.elective")}</Badge> : null}
                      {c.source === "verified" ? <Badge tone="success">{t("source.verified")}</Badge> : null}
                    </div>
                  </button>
                );
              })}
          </section>
        ))}
      </div>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        {selected ? (
          <DialogContent
            title={<span>{name(selected)}</span>}
            description={<span dir="ltr">{selected.code} · {t("credits", { count: selected.creditHours })}</span>}
            closeLabel={tc("actions.close")}
          >
            <div className="space-y-4 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <CourseStateBadge state={selected.state} />
                <Badge tone="outline">{t(`requirement.${selected.requirementType}`)}</Badge>
                {selected.source ? <Badge tone={selected.source === "verified" ? "success" : "neutral"}>{t(`source.${selected.source}`)}</Badge> : null}
              </div>
              <p className="text-muted">{t(`stateHelp.${selected.state}`)}</p>

              {selectedGroups.length > 0 ? (
                <div className="space-y-2">
                  {selectedGroups.map((g, i) => (
                    <div key={i} className="rounded-md border border-border p-3">
                      <p className="mb-1.5 text-xs font-medium text-muted">
                        {g.ids.length > 1 && g.min < g.ids.length ? t("plan.requiresAny", { min: g.min }) : t("plan.requires")}
                      </p>
                      <ul className="space-y-1">
                        {g.ids.map((id) => {
                          const pre = byId.get(id);
                          return pre ? (
                            <li key={id} className="flex items-center justify-between gap-2">
                              <span><span dir="ltr" className="text-muted">{pre.code}</span> · {name(pre)}</span>
                              <CourseStateBadge state={pre.state} />
                            </li>
                          ) : null;
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : null}

              {selected.coreqs.length > 0 ? (
                <p className="flex items-start gap-2 text-muted">
                  <Link2 className="mt-0.5 size-4 shrink-0" />
                  {t("plan.takeWith")}: {selected.coreqs.flat().map((id) => byId.get(id)?.code).join("، ")}
                </p>
              ) : null}

              <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                {selected.source !== "verified" ? (
                  <>
                    {selected.state !== "completed" ? (
                      <Button size="sm" disabled={pending || selected.missing.length > 0} onClick={() => update(selected, "completed")}>
                        {t("plan.markCompleted")}
                      </Button>
                    ) : null}
                    {selected.state !== "in_progress" && selected.state !== "completed" ? (
                      <Button size="sm" variant="secondary" disabled={pending} onClick={() => update(selected, "in_progress")}>
                        {t("plan.markInProgress")}
                      </Button>
                    ) : null}
                    {selected.state === "completed" || selected.state === "in_progress" ? (
                      <Button size="sm" variant="ghost" disabled={pending} onClick={() => update(selected, "none")}>
                        {t("plan.unmark")}
                      </Button>
                    ) : null}
                  </>
                ) : (
                  <p className="text-xs text-muted">{t("plan.verifiedLocked")}</p>
                )}
                <Button size="sm" variant="soft" asChild className="ms-auto">
                  <Link href={`/courses/${selected.id}`}>
                    {t("plan.openCourse")}
                    <ArrowUpRight className="rtl-flip" />
                  </Link>
                </Button>
              </div>
            </div>
          </DialogContent>
        ) : null}
      </Dialog>
    </div>
  );
}
