"use client";
import { useActionState, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { submitClaimAction } from "@/actions/professor";
import { initialState } from "@/actions/types";
import { SubmitButton } from "@/components/form-bits";
import { Field, Select, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/misc";

export function ClaimForm({ courses }: { courses: { id: string; label: string }[] }) {
  const t = useTranslations("professor.claims");
  const tc = useTranslations("common");
  const ta = useTranslations("auth.errors");
  const [state, action] = useActionState(submitClaimAction, initialState);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) {
      toast.success(t("submitted"));
      ref.current?.reset();
    }
  }, [state, t]);
  const fe = state.fieldErrors ?? {};
  return (
    <form ref={ref} action={action} className="space-y-4">
      {state.error ? (
        <Alert tone="danger">{state.error === "duplicate" ? t("duplicate") : state.error === "notVerified" ? t("notVerified") : tc(`errors.${state.error === "rateLimited" ? "rateLimited" : "generic"}`)}</Alert>
      ) : null}
      <Field label={t("course")} htmlFor="courseId" error={fe.courseId ? ta("required") : undefined}>
        <Select id="courseId" name="courseId" defaultValue="" required aria-describedby="courseId-error">
          <option value="" disabled>{t("coursePlaceholder")}</option>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </Select>
      </Field>
      <Field label={t("evidence")} htmlFor="evidence" hint={t("evidenceHint")} error={fe.evidence ? ta("required") : undefined}>
        <Textarea id="evidence" name="evidence" rows={3} required minLength={10} maxLength={2000} aria-describedby="evidence-error" />
      </Field>
      <SubmitButton>{t("submit")}</SubmitButton>
    </form>
  );
}
