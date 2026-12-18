"use client";
import { useActionState, useEffect, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { addPrereqGroupAction, saveCourseAction } from "@/actions/admin";
import { initialState } from "@/actions/types";
import { SubmitButton } from "@/components/form-bits";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/misc";

type Course = {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  creditHours: number;
  category: "university" | "faculty" | "major";
  isDemo: boolean;
};

export function CourseEditForm({ course }: { course: Course }) {
  const t = useTranslations("admin.academic");
  const ts = useTranslations("student.category");
  const tc = useTranslations("common");
  const [state, action] = useActionState(saveCourseAction, initialState);
  const [status, setStatus] = useState(course.isDemo ? "demo" : "verified");
  useEffect(() => {
    if (state.ok) toast.success(tc("states.saved"));
  }, [state, tc]);
  const fe = state.fieldErrors ?? {};
  const inv = (k: string) => (fe[k] ? (fe[k] === "sourceRequired" ? t("sourceRequired") : tc("errors.invalid")) : undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={course.id} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t("code")} htmlFor="code" error={inv("code")}><Input id="code" name="code" defaultValue={course.code} dir="ltr" required /></Field>
        <Field label={t("credits")} htmlFor="creditHours" error={inv("creditHours")}><Input id="creditHours" name="creditHours" type="number" min={0} max={12} defaultValue={course.creditHours} required /></Field>
        <Field label={t("category")} htmlFor="category">
          <Select id="category" name="category" defaultValue={course.category}>
            {(["university", "faculty", "major"] as const).map((c) => <option key={c} value={c}>{ts(c)}</option>)}
          </Select>
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("nameAr")} htmlFor="nameAr" error={inv("nameAr")}><Input id="nameAr" name="nameAr" defaultValue={course.nameAr} dir="rtl" lang="ar" required /></Field>
        <Field label={t("nameEn")} htmlFor="nameEn" error={inv("nameEn")}><Input id="nameEn" name="nameEn" defaultValue={course.nameEn} dir="ltr" lang="en" required /></Field>
        <Field label={t("descriptionAr")} htmlFor="descriptionAr"><Textarea id="descriptionAr" name="descriptionAr" defaultValue={course.descriptionAr ?? ""} dir="rtl" lang="ar" rows={3} /></Field>
        <Field label={t("descriptionEn")} htmlFor="descriptionEn"><Textarea id="descriptionEn" name="descriptionEn" defaultValue={course.descriptionEn ?? ""} dir="ltr" lang="en" rows={3} /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("dataStatus")} htmlFor="isDemo">
          <Select id="isDemo" name="isDemo" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="demo">{t("demo")}</option>
            <option value="verified">{t("verified")}</option>
          </Select>
        </Field>
        {status === "verified" ? (
          <Field label={t("sourceNote")} htmlFor="sourceNote" hint={t("sourceHint")} error={inv("sourceNote")}>
            <Input id="sourceNote" name="sourceNote" required aria-describedby="sourceNote-error" />
          </Field>
        ) : null}
      </div>
      <SubmitButton>{tc("actions.save")}</SubmitButton>
    </form>
  );
}

export function AddPrereqForm({ courseId, options }: { courseId: string; options: { id: string; label: string }[] }) {
  const t = useTranslations("admin.academic");
  const td = useTranslations("admin.decision");
  const [kind, setKind] = useState<"prerequisite" | "corequisite">("prerequisite");
  const [selected, setSelected] = useState<string[]>([]);
  const [min, setMin] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-3">
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("kind")} htmlFor="pr-kind">
          <Select id="pr-kind" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            <option value="prerequisite">{t("prerequisite")}</option>
            <option value="corequisite">{t("corequisite")}</option>
          </Select>
        </Field>
        <Field label={t("minRequired")} htmlFor="pr-min">
          <Input id="pr-min" type="number" min={1} max={Math.max(1, selected.length)} value={min} onChange={(e) => setMin(Number(e.target.value))} />
        </Field>
      </div>
      <Field label={t("requiredCourses")} htmlFor="pr-courses">
        <Select id="pr-courses" multiple size={8} value={selected} onChange={(e) => setSelected([...e.target.selectedOptions].map((o) => o.value))} className="h-auto py-1">
          {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </Select>
      </Field>
      <Button
        size="sm"
        disabled={pending || selected.length === 0}
        onClick={() =>
          start(async () => {
            setError(null);
            const res = await addPrereqGroupAction(courseId, kind, selected, min);
            if (res.ok) {
              toast.success(td("done"));
              setSelected([]);
              setMin(1);
            } else setError(td(`errors.${(res.error ?? "generic") as "generic"}`));
          })
        }
      >
        {t("addGroup")}
      </Button>
    </div>
  );
}
