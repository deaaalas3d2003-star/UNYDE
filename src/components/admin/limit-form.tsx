"use client";
import { useActionState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { setDailyLimitAction } from "@/actions/admin";
import { initialState } from "@/actions/types";
import { SubmitButton } from "@/components/form-bits";
import { Field, Input } from "@/components/ui/input";

export function LimitForm({ value }: { value: number }) {
  const t = useTranslations("admin.ai");
  const tc = useTranslations("common");
  const [state, action] = useActionState(setDailyLimitAction, initialState);
  useEffect(() => {
    if (state.ok) toast.success(tc("states.saved"));
  }, [state, tc]);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <Field label={t("limit")} htmlFor="limit" hint={t("limitHint")} error={state.fieldErrors?.limit ? tc("errors.invalid") : undefined}>
        <Input id="limit" name="limit" type="number" min={0} max={10000} defaultValue={value} className="w-40" />
      </Field>
      <SubmitButton size="md">{t("save")}</SubmitButton>
    </form>
  );
}
