"use client";
import { useActionState, useMemo, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { completeStudentOnboardingAction } from "@/actions/onboarding";
import { setLocaleAction } from "@/actions/preferences";
import { initialState } from "@/actions/types";
import { SubmitButton } from "@/components/form-bits";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Field, Select } from "@/components/ui/input";
import { Alert, Progress } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

type Named = { id: string; nameAr: string; nameEn: string };
export type OnboardingData = {
  universities: Named[];
  faculties: (Named & { universityId: string })[];
  specializations: (Named & { facultyId: string; planId: string | null; isDemo: boolean })[];
  planCourses: { planId: string; id: string; code: string; nameAr: string; nameEn: string; category: string; creditHours: number }[];
  prereqs: { courseId: string; min: number; ids: string[] }[];
};

const STEPS = ["language", "program", "year", "courses", "review"] as const;

export function StudentOnboarding({ data, initialLocale }: { data: OnboardingData; initialLocale: "ar" | "en" }) {
  const t = useTranslations("onboarding");
  const tc = useTranslations("common");
  const tcat = useTranslations("student.category");
  const locale = useLocale();
  const name = (n: Named) => (locale === "ar" ? n.nameAr : n.nameEn);
  const [step, setStep] = useState(0);
  const [lang, setLang] = useState(initialLocale);
  const [pending, start] = useTransition();
  const [universityId, setUniversityId] = useState(data.universities.length === 1 ? data.universities[0].id : "");
  const [facultyId, setFacultyId] = useState("");
  const [specializationId, setSpecializationId] = useState("");
  const [year, setYear] = useState("");
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [state, action] = useActionState(completeStudentOnboardingAction, initialState);

  const faculties = data.faculties.filter((f) => f.universityId === universityId);
  const specs = data.specializations.filter((s) => s.facultyId === facultyId);
  const spec = data.specializations.find((s) => s.id === specializationId);
  const courses = data.planCourses.filter((c) => c.planId === spec?.planId);
  const byId = new Map(courses.map((c) => [c.id, c]));

  const inconsistent = useMemo(() => {
    return [...completed].filter((id) =>
      data.prereqs
        .filter((g) => g.courseId === id)
        .some((g) => g.ids.filter((x) => completed.has(x)).length < Math.min(g.min, g.ids.length)),
    );
  }, [completed, data.prereqs]);

  const canNext =
    step === 0 ||
    (step === 1 && universityId && facultyId && specializationId && spec?.planId) ||
    step === 2 ||
    (step === 3 && inconsistent.length === 0);

  const toggle = (id: string) =>
    setCompleted((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const categories = ["university", "faculty", "major"] as const;
  const Next = locale === "ar" ? ChevronLeft : ChevronRight;
  const Prev = locale === "ar" ? ChevronRight : ChevronLeft;

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <div className="flex items-center justify-between text-xs text-muted">
          <span>{t("step", { current: step + 1, total: STEPS.length })}</span>
          <span>{t(`steps.${STEPS[step]}`)}</span>
        </div>
        <Progress value={((step + 1) / STEPS.length) * 100} label={t("step", { current: step + 1, total: STEPS.length })} />
      </div>

      <div className="rounded-xl border border-border bg-surface p-5 shadow-card sm:p-6">
        {step === 0 && (
          <section className="space-y-4">
            <h2 className="text-lg font-semibold">{t("language.title")}</h2>
            <p className="text-sm text-muted">{t("language.body")}</p>
            <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={t("language.title")}>
              {(["ar", "en"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  role="radio"
                  aria-checked={lang === l}
                  lang={l}
                  disabled={pending}
                  onClick={() => {
                    setLang(l);
                    start(() => setLocaleAction(l));
                  }}
                  className={cn(
                    "flex items-center justify-between rounded-lg border p-4 text-start text-base font-medium",
                    lang === l ? "border-primary bg-primary-soft" : "border-border hover:bg-surface-2",
                  )}
                >
                  {tc(`language.${l}`)}
                  {lang === l ? <Check className="size-5 text-primary" aria-hidden /> : null}
                </button>
              ))}
            </div>
          </section>
        )}

        {step === 1 && (
          <section className="space-y-4">
            <h2 className="text-lg font-semibold">{t("program.title")}</h2>
            <Field label={t("program.university")} htmlFor="university">
              <Select id="university" value={universityId} onChange={(e) => { setUniversityId(e.target.value); setFacultyId(""); setSpecializationId(""); }}>
                <option value="">{t("program.choose")}</option>
                {data.universities.map((u) => <option key={u.id} value={u.id}>{name(u)}</option>)}
              </Select>
            </Field>
            <Field label={t("program.faculty")} htmlFor="faculty">
              <Select id="faculty" value={facultyId} disabled={!universityId} onChange={(e) => { setFacultyId(e.target.value); setSpecializationId(""); }}>
                <option value="">{t("program.choose")}</option>
                {faculties.map((f) => <option key={f.id} value={f.id}>{name(f)}</option>)}
              </Select>
            </Field>
            <Field label={t("program.specialization")} htmlFor="specialization">
              <Select id="specialization" value={specializationId} disabled={!facultyId} onChange={(e) => { setSpecializationId(e.target.value); setCompleted(new Set()); }}>
                <option value="">{t("program.choose")}</option>
                {specs.map((s) => <option key={s.id} value={s.id}>{name(s)}</option>)}
              </Select>
            </Field>
            {spec?.isDemo ? <Alert tone="warning" title={tc("demo.badge")}>{tc("demo.planNotice")}</Alert> : null}
          </section>
        )}

        {step === 2 && (
          <section className="space-y-4">
            <h2 className="text-lg font-semibold">{t("year.title")}</h2>
            <Field label={t("year.label")} htmlFor="year" hint={t("year.optional")}>
              <Select id="year" value={year} onChange={(e) => setYear(e.target.value)}>
                <option value="">{t("program.choose")}</option>
                {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{t("year.option", { n })}</option>)}
              </Select>
            </Field>
          </section>
        )}

        {step === 3 && (
          <section className="space-y-4">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold">{t("courses.title")}</h2>
              <p className="text-sm text-muted">{t("courses.body")}</p>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium" aria-live="polite">{t("courses.selected", { count: completed.size })}</span>
              <Button variant="ghost" size="sm" onClick={() => setCompleted(new Set())}>{t("courses.none")}</Button>
            </div>
            {inconsistent.length > 0 ? (
              <Alert tone="warning" title={t("courses.inconsistent", { courses: inconsistent.map((id) => byId.get(id)?.code).join("، ") })} />
            ) : null}
            {categories.map((cat) => {
              const list = courses.filter((c) => c.category === cat);
              if (!list.length) return null;
              return (
                <fieldset key={cat} className="space-y-2">
                  <legend className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">
                    {tcat(cat)}
                  </legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {list.map((c) => (
                      <label
                        key={c.id}
                        className={cn(
                          "flex cursor-pointer items-start gap-3 rounded-md border p-3 text-sm transition-colors",
                          completed.has(c.id) ? "border-primary bg-primary-soft" : "border-border hover:bg-surface-2",
                        )}
                      >
                        <input type="checkbox" className="mt-0.5 size-4 accent-[var(--primary)]" checked={completed.has(c.id)} onChange={() => toggle(c.id)} />
                        <span className="min-w-0">
                          <span className="block font-medium leading-snug">{name(c)}</span>
                          <span className="text-xs text-muted" dir="ltr">{c.code} · {c.creditHours} cr</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              );
            })}
          </section>
        )}

        {step === 4 && (
          <form action={action} className="space-y-4">
            <h2 className="text-lg font-semibold">{t("review.title")}</h2>
            {state.error ? (
              <Alert tone="danger" title={state.error === "inconsistent" ? t("courses.inconsistent", { courses: String(state.errorParams?.courses ?? "") }) : t(`errors.${state.error}`)} />
            ) : null}
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-muted">{t("program.university")}</dt><dd className="font-medium">{name(data.universities.find((u) => u.id === universityId)!)}</dd></div>
              <div><dt className="text-muted">{t("program.faculty")}</dt><dd className="font-medium">{name(data.faculties.find((f) => f.id === facultyId)!)}</dd></div>
              <div><dt className="text-muted">{t("program.specialization")}</dt><dd className="flex flex-wrap items-center gap-2 font-medium">{spec ? name(spec) : ""}{spec?.isDemo ? <Badge tone="warning">{tc("demo.badge")}</Badge> : null}</dd></div>
              <div><dt className="text-muted">{t("year.label")}</dt><dd className="font-medium">{year ? t("year.option", { n: year }) : "—"}</dd></div>
              <div className="sm:col-span-2"><dt className="text-muted">{t("review.completed")}</dt><dd className="font-medium">{t("courses.selected", { count: completed.size })}</dd></div>
            </dl>
            <Alert tone="info">{t("review.verifyNote")}</Alert>
            <input type="hidden" name="universityId" value={universityId} />
            <input type="hidden" name="facultyId" value={facultyId} />
            <input type="hidden" name="specializationId" value={specializationId} />
            <input type="hidden" name="academicYear" value={year} />
            {[...completed].map((id) => <input key={id} type="hidden" name="completed" value={id} />)}
            <div className="flex justify-between gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setStep(3)}><Prev className="size-4" />{tc("actions.back")}</Button>
              <SubmitButton>{t("review.finish")}</SubmitButton>
            </div>
          </form>
        )}

        {step < 4 && (
          <div className="mt-6 flex justify-between gap-2">
            <Button variant="secondary" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
              <Prev className="size-4" />{tc("actions.back")}
            </Button>
            <Button onClick={() => setStep((s) => s + 1)} disabled={!canNext || pending}>
              {tc("actions.continue")}<Next className="size-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
