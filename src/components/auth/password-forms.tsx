"use client";
import Link from "next/link";
import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { requestPasswordResetAction, resetPasswordAction } from "@/actions/auth";
import { initialState } from "@/actions/types";
import { SubmitButton } from "@/components/form-bits";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/misc";

export function ForgotPasswordForm() {
  const t = useTranslations("auth");
  const [state, action] = useActionState(requestPasswordResetAction, initialState);
  if (state.ok) return <Alert tone="success" title={t("forgot.sent")} />;
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error ? <Alert tone="danger" title={t(`errors.${state.error}`)} /> : null}
      <Field label={t("forgot.email")} htmlFor="email" error={fe.email && t(`errors.${fe.email}`)}>
        <Input id="email" name="email" type="email" autoComplete="email" required dir="ltr" aria-invalid={!!fe.email} />
      </Field>
      <SubmitButton className="w-full" size="lg">{t("forgot.submit")}</SubmitButton>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const t = useTranslations("auth");
  const [state, action] = useActionState(resetPasswordAction, initialState);
  if (state.ok)
    return (
      <Alert tone="success" title={t("reset.done")}>
        <Link href="/sign-in">{t("forgot.back")}</Link>
      </Alert>
    );
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error ? <Alert tone="danger" title={t(`errors.${state.error}`)} /> : null}
      <input type="hidden" name="token" value={token} />
      <Field label={t("reset.password")} htmlFor="password" error={fe.password && t(`errors.${fe.password}`)}>
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required dir="ltr" />
      </Field>
      <SubmitButton className="w-full" size="lg">{t("reset.submit")}</SubmitButton>
    </form>
  );
}
