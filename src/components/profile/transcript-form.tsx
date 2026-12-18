"use client";
import { useActionState, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { uploadTranscriptAction } from "@/actions/profile";
import { initialState } from "@/actions/types";
import { SubmitButton } from "@/components/form-bits";
import { Field } from "@/components/ui/input";
import { FileInput } from "@/components/ui/file-input";
import { Alert } from "@/components/ui/misc";

export function TranscriptForm({ maxMb }: { maxMb: number }) {
  const t = useTranslations("student.profile");
  const tc = useTranslations("common");
  const [state, action] = useActionState(uploadTranscriptAction, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) {
      toast.success(t("transcript.submitted"));
      formRef.current?.reset();
    }
  }, [state, t]);
  const fe = state.fieldErrors?.file;
  return (
    <form ref={formRef} action={action} className="space-y-3">
      {state.error ? (
        <Alert tone="danger">{state.error === "alreadyPending" ? t("alreadyPending") : tc(`errors.${state.error === "rateLimited" ? "rateLimited" : "generic"}`)}</Alert>
      ) : null}
      <Field label={t("transcript.file")} htmlFor="transcript-file" error={fe ? tc(`errors.file.${fe}`, { max: maxMb }) : undefined}>
        <FileInput id="transcript-file" name="file" chooseLabel={tc("actions.chooseFile")} emptyLabel={tc("actions.noFile")} required accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" aria-describedby="transcript-file-error" />
      </Field>
      <SubmitButton size="sm" pendingLabel={tc("actions.uploading")}>{t("transcript.submit")}</SubmitButton>
    </form>
  );
}
