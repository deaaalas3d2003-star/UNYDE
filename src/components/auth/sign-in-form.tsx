"use client";
import Link from "next/link";
import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { signInAction } from "@/actions/auth";
import { initialState } from "@/actions/types";
import { SubmitButton } from "@/components/form-bits";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/misc";

export function SignInForm() {
  const t = useTranslations("auth");
  const [state, action] = useActionState(signInAction, initialState);
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error ? <Alert tone="danger" title={t(`errors.${state.error}`)} /> : null}
      <Field label={t("signIn.identifier")} htmlFor="identifier" hint={t("signIn.identifierHint")} error={fe.identifier && t(`errors.${fe.identifier}`)}>
        <Input id="identifier" name="identifier" autoComplete="username" required aria-invalid={!!fe.identifier} aria-describedby="identifier-error" dir="ltr" className="text-start" />
      </Field>
      <Field label={t("signIn.password")} htmlFor="password" error={fe.password && t(`errors.${fe.password}`)}>
        <Input id="password" name="password" type="password" autoComplete="current-password" required aria-invalid={!!fe.password} dir="ltr" />
      </Field>
      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-sm text-primary hover:underline">
          {t("signIn.forgot")}
        </Link>
      </div>
      <SubmitButton className="w-full" size="lg">
        {t("signIn.submit")}
      </SubmitButton>
    </form>
  );
}
