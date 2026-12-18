"use client";
import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { submitCopyrightAction } from "@/actions/materials";
import { initialState } from "@/actions/types";
import { SubmitButton } from "@/components/form-bits";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/misc";

export function CopyrightForm() {
  const t = useTranslations("legal.copyright");
  const [state, action] = useActionState(submitCopyrightAction, initialState);
  if (state.ok) return <Alert tone="success">{t("sent")}</Alert>;
  const fe = state.fieldErrors ?? {};
  const err = (k: string) => (fe[k] ? t(`errors.${fe[k]}` as "errors.required") : undefined);
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error ? <Alert tone="danger">{t(`errors.${state.error === "rateLimited" ? "rateLimited" : "generic"}`)}</Alert> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("name")} htmlFor="claimantName" error={err("claimantName")}>
          <Input id="claimantName" name="claimantName" required autoComplete="name" aria-describedby="claimantName-error" />
        </Field>
        <Field label={t("email")} htmlFor="claimantEmail" error={err("claimantEmail")}>
          <Input id="claimantEmail" name="claimantEmail" type="email" required autoComplete="email" dir="ltr" aria-describedby="claimantEmail-error" />
        </Field>
      </div>
      <Field label={t("material")} htmlFor="materialUrl" hint={t("materialHint")}>
        <Input id="materialUrl" name="materialUrl" type="url" dir="ltr" />
      </Field>
      <Field label={t("work")} htmlFor="workDescription" hint={t("workHint")} error={err("workDescription")}>
        <Textarea id="workDescription" name="workDescription" rows={2} required aria-describedby="workDescription-error" />
      </Field>
      <Field label={t("details")} htmlFor="details" hint={t("detailsHint")} error={err("details")}>
        <Textarea id="details" name="details" rows={5} required aria-describedby="details-error" />
      </Field>
      <div className="space-y-1">
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="goodFaith" className="mt-1 accent-[var(--color-primary)]" required />
          {t("goodFaith")}
        </label>
        {fe.goodFaith ? <p className="text-sm text-danger">{t("errors.goodFaith")}</p> : null}
      </div>
      <SubmitButton>{t("submit")}</SubmitButton>
    </form>
  );
}
