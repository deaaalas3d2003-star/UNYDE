"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { GraduationCap, Presentation } from "lucide-react";
import { signUpProfessorAction, signUpStudentAction } from "@/actions/auth";
import { initialState } from "@/actions/types";
import { SubmitButton } from "@/components/form-bits";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

export function SignUpForm({ professorDomains }: { professorDomains: string }) {
  const t = useTranslations("auth");
  const [kind, setKind] = useState<"student" | "professor">("student");
  const [sState, sAction] = useActionState(signUpStudentAction, initialState);
  const [pState, pAction] = useActionState(signUpProfessorAction, initialState);
  const state = kind === "student" ? sState : pState;
  const fe = state.fieldErrors ?? {};
  const err = (k: string) => (fe[k] ? t(`errors.${fe[k]}`) : undefined);

  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-2 text-sm font-medium">{t("signUp.subtitle")}</legend>
        <div className="grid grid-cols-2 gap-3" role="radiogroup">
          {(
            [
              ["student", GraduationCap],
              ["professor", Presentation],
            ] as const
          ).map(([k, Icon]) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              onClick={() => setKind(k)}
              className={cn(
                "flex flex-col items-start gap-1.5 rounded-lg border p-3 text-start transition-colors",
                kind === k ? "border-primary bg-primary-soft" : "border-border bg-surface hover:bg-surface-2",
              )}
            >
              <Icon className={cn("size-5", kind === k ? "text-primary" : "text-muted")} aria-hidden />
              <span className="text-sm font-medium">{t(`signUp.${k}`)}</span>
              <span className="text-xs text-muted">{t(`signUp.${k}Desc`)}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <form action={kind === "student" ? sAction : pAction} className="space-y-4" noValidate key={kind}>
        {state.error ? <Alert tone="danger" title={t(`errors.${state.error}`)} /> : null}
        <Field label={t("signUp.name")} htmlFor="name" error={err("name")}>
          <Input id="name" name="name" autoComplete="name" required aria-invalid={!!fe.name} />
        </Field>
        {kind === "student" ? (
          <>
            <Field label={t("signUp.studentId")} htmlFor="studentId" hint={t("signUp.studentIdHint")} error={err("studentId")}>
              <Input id="studentId" name="studentId" inputMode="numeric" autoComplete="username" required aria-invalid={!!fe.studentId} dir="ltr" />
            </Field>
            <Field label={t("signUp.email")} htmlFor="email" hint={t("signUp.studentEmailHint")} error={err("email")}>
              <Input id="email" name="email" type="email" autoComplete="email" required aria-invalid={!!fe.email} dir="ltr" />
            </Field>
          </>
        ) : (
          <>
            <Field label={t("signUp.universityEmail")} htmlFor="email" hint={t("signUp.universityEmailHint", { domains: professorDomains })} error={err("email")}>
              <Input id="email" name="email" type="email" autoComplete="email" required aria-invalid={!!fe.email} dir="ltr" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("signUp.title")} htmlFor="title">
                <Input id="title" name="title" />
              </Field>
              <Field label={t("signUp.department")} htmlFor="department">
                <Input id="department" name="department" />
              </Field>
            </div>
          </>
        )}
        <Field label={t("signUp.password")} htmlFor="password" hint={t("signUp.passwordHint")} error={err("password")}>
          <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required aria-invalid={!!fe.password} dir="ltr" />
        </Field>
        <div className="space-y-1">
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="acceptTerms" className="mt-1 size-4 accent-[var(--primary)]" required />
            <span>
              {t.rich("signUp.acceptTerms", {
                terms: (c) => <Link href="/terms" className="text-primary underline" target="_blank">{c}</Link>,
                privacy: (c) => <Link href="/privacy" className="text-primary underline" target="_blank">{c}</Link>,
              })}
            </span>
          </label>
          {fe.acceptTerms ? <p role="alert" className="text-xs text-danger">{t("errors.acceptTerms")}</p> : null}
        </div>
        <Alert tone="info">{kind === "student" ? t("signUp.identityNotice") : t("signUp.professorNotice")}</Alert>
        <SubmitButton className="w-full" size="lg">
          {t("signUp.submit")}
        </SubmitButton>
      </form>
    </div>
  );
}
