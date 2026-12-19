"use client";
import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { verifyTwoFactorAction } from "@/actions/auth";
import { initialState } from "@/actions/types";
import { SubmitButton } from "@/components/form-bits";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/misc";

export function TwoFactorForm() {
  const t = useTranslations("auth");
  const [method, setMethod] = useState<"totp" | "backup">("totp");
  const [state, action] = useActionState(verifyTwoFactorAction, initialState);
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error ? <Alert tone="danger" title={t(`errors.${state.error}`)} /> : null}
      <input type="hidden" name="method" value={method} />
      <Field
        label={method === "totp" ? t("twoFactor.code") : t("twoFactor.backupCode")}
        htmlFor="code"
        hint={method === "totp" ? t("twoFactor.codeHint") : t("twoFactor.backupHint")}
        error={state.fieldErrors?.code ? t("errors.codeInvalid") : undefined}
      >
        <Input
          id="code"
          name="code"
          key={method}
          inputMode={method === "totp" ? "numeric" : "text"}
          autoComplete="one-time-code"
          autoFocus
          required
          dir="ltr"
          className="text-center font-mono text-lg tracking-widest"
          maxLength={32}
          aria-invalid={!!state.fieldErrors?.code}
        />
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="trustDevice" className="size-4 accent-[var(--color-primary)]" />
        {t("twoFactor.trustDevice")}
      </label>
      <SubmitButton className="w-full" size="lg">{t("twoFactor.submit")}</SubmitButton>
      <button
        type="button"
        className="w-full text-center text-sm text-primary hover:underline"
        onClick={() => setMethod((m) => (m === "totp" ? "backup" : "totp"))}
      >
        {method === "totp" ? t("twoFactor.useBackup") : t("twoFactor.useApp")}
      </button>
    </form>
  );
}
