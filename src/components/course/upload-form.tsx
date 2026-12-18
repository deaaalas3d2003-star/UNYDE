"use client";
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { uploadMaterialAction } from "@/actions/materials";
import { initialState } from "@/actions/types";
import { SubmitButton } from "@/components/form-bits";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/misc";

const KINDS = ["lecture", "slides", "notes", "past_exam", "practice", "other"] as const;

export function UploadForm({ courseId, role, maxMb }: { courseId: string; role: "student" | "professor" | "admin"; maxMb: number }) {
  const t = useTranslations("course");
  const tc = useTranslations("common");
  const router = useRouter();
  const [state, action] = useActionState(uploadMaterialAction, initialState);
  const fe = state.fieldErrors ?? {};

  useEffect(() => {
    if (state.ok && state.data) {
      toast.success(state.data.visibility === "private" ? t("upload.successPrivate") : t("upload.success"));
      router.push(`/courses/${courseId}/materials/${state.data.id}`);
    }
  }, [state, courseId, router, t]);

  const fileError = fe.file
    ? fe.file === "invalid"
      ? tc("errors.invalid")
      : tc(`errors.file.${fe.file}`, { max: maxMb })
    : undefined;
  const err = (k: string) => (fe[k] ? (fe[k] === "titleRequired" || fe[k] === "rightsRequired" ? t(`upload.${fe[k]}`) : tc("errors.invalid")) : undefined);

  return (
    <form action={action} className="space-y-5" encType="multipart/form-data">
      <input type="hidden" name="courseId" value={courseId} />
      {state.error ? <Alert tone="danger" title={tc(`errors.${state.error === "forbidden" ? "forbidden" : state.error === "rateLimited" ? "rateLimited" : "generic"}`)} /> : null}

      <Field label={t("upload.file")} htmlFor="file" hint={t("upload.fileHint", { max: maxMb })} error={fileError}>
        <Input
          id="file"
          name="file"
          type="file"
          required
          accept=".pdf,.pptx,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
          aria-invalid={!!fe.file}
          aria-describedby="file-error"
          className="file:me-3 file:rounded file:border-0 file:bg-primary-soft file:px-3 file:py-1 file:text-sm file:text-primary"
        />
      </Field>

      <Field label={t("upload.titleLabel")} htmlFor="title" error={err("title")}>
        <Input id="title" name="title" required maxLength={160} aria-invalid={!!fe.title} aria-describedby="title-error" />
      </Field>
      <Field label={t("upload.description")} htmlFor="description">
        <Textarea id="description" name="description" rows={3} maxLength={1000} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t("upload.kind")} htmlFor="kind">
          <Select id="kind" name="kind" defaultValue={role === "student" ? "notes" : "lecture"}>
            {KINDS.map((k) => (
              <option key={k} value={k}>{t(`materials.kind.${k}`)}</option>
            ))}
          </Select>
        </Field>
        <Field label={t("upload.chapter")} htmlFor="chapter" error={err("chapter")}>
          <Input id="chapter" name="chapter" type="number" min={1} max={99} inputMode="numeric" />
        </Field>
        <Field label={t("upload.lectureNumber")} htmlFor="lectureNumber" error={err("lectureNumber")}>
          <Input id="lectureNumber" name="lectureNumber" type="number" min={1} max={99} inputMode="numeric" />
        </Field>
      </div>

      <details className="rounded-md border border-border p-3 text-sm">
        <summary className="cursor-pointer font-medium">{t("upload.examType")} · {t("upload.semester")} · {t("upload.academicYear")}</summary>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <Field label={t("upload.semester")} htmlFor="semesterLabel" hint={t("upload.semesterHint")}>
            <Input id="semesterLabel" name="semesterLabel" maxLength={60} />
          </Field>
          <Field label={t("upload.academicYear")} htmlFor="academicYear" hint={t("upload.academicYearHint")}>
            <Input id="academicYear" name="academicYear" maxLength={20} dir="ltr" />
          </Field>
          <Field label={t("upload.examType")} htmlFor="examType" hint={t("upload.examTypeHint")}>
            <Input id="examType" name="examType" maxLength={60} />
          </Field>
        </div>
      </details>

      {role === "student" ? (
        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-medium">{t("upload.visibility")}</legend>
          <label className="flex items-start gap-2 text-sm">
            <input type="radio" name="visibility" value="shared" defaultChecked className="mt-1 accent-[var(--color-primary)]" />
            {t("upload.visibilityShared")}
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input type="radio" name="visibility" value="private" className="mt-1 accent-[var(--color-primary)]" />
            {t("upload.visibilityPrivate")}
          </label>
        </fieldset>
      ) : (
        <input type="hidden" name="visibility" value="shared" />
      )}

      <div className="space-y-1">
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="rights" required className="mt-1 accent-[var(--color-primary)]" aria-invalid={!!fe.rights} aria-describedby="rights-error" />
          {t("upload.rights")}
        </label>
        {fe.rights ? <p id="rights-error" className="text-sm text-danger">{t("upload.rightsRequired")}</p> : null}
      </div>

      <SubmitButton pendingLabel={tc("actions.uploading")}>{t("upload.submit")}</SubmitButton>
    </form>
  );
}
