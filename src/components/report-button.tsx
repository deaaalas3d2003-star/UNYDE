"use client";
import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { reportContentAction } from "@/actions/materials";
import { initialState, type ActionState } from "@/actions/types";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/form-bits";
import { Alert } from "@/components/ui/misc";

const REASONS = ["incorrect", "inappropriate", "copyright", "wrong_course", "misleading", "identity", "other"] as const;

export function ReportButton({
  targetType,
  targetId,
  label,
  variant = "ghost",
  size = "sm",
  iconOnly = false,
}: {
  targetType: "material" | "question" | "chat_message" | "course" | "user";
  targetId: string;
  label?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  iconOnly?: boolean;
}) {
  const t = useTranslations("course.report");
  const tc = useTranslations("common");
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(async (prev: ActionState, formData: FormData) => {
    const result = await reportContentAction(prev, formData);
    if (result.ok) {
      toast.success(t("sent"));
      setOpen(false);
    }
    return result;
  }, initialState);
  const text = label ?? tc("actions.report");
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={variant} size={iconOnly ? "icon" : size} aria-label={iconOnly ? text : undefined} title={iconOnly ? text : undefined}>
          <Flag aria-hidden />
          {iconOnly ? null : text}
        </Button>
      </DialogTrigger>
      <DialogContent title={t("title")} description={t("description")} closeLabel={tc("actions.close")}>
        <form action={action} className="space-y-4">
          <input type="hidden" name="targetType" value={targetType} />
          <input type="hidden" name="targetId" value={targetId} />
          {state.error ? <Alert tone="danger" title={tc(`errors.${state.error === "rateLimited" ? "rateLimited" : "generic"}`)} /> : null}
          <Field label={t("reason")} htmlFor={`reason-${targetId}`}>
            <Select id={`reason-${targetId}`} name="reason" defaultValue="incorrect">
              {REASONS.map((r) => (
                <option key={r} value={r}>{t(`reasons.${r}`)}</option>
              ))}
            </Select>
          </Field>
          <Field label={t("details")} htmlFor={`details-${targetId}`}>
            <Textarea id={`details-${targetId}`} name="details" rows={4} maxLength={2000} />
          </Field>
          <div className="flex justify-end gap-2">
            <SubmitButton>{t("submit")}</SubmitButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
