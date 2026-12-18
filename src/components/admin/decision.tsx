"use client";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  completeDeletionAction,
  removePrereqGroupAction,
  resolveCopyrightAction,
  resolveReportAction,
  reviewClaimAction,
  reviewMaterialAction,
  reviewProfessorAction,
  reviewTranscriptAction,
  setUserRoleAction,
  setUserStatusAction,
} from "@/actions/admin";
import type { ActionState } from "@/actions/types";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Select, Textarea } from "@/components/ui/input";

type Kind = "material" | "professor" | "claim" | "transcript" | "report" | "copyright";

const run = (kind: Kind, id: string, decision: string, note: string, extra: boolean): Promise<ActionState> => {
  switch (kind) {
    case "material":
      return reviewMaterialAction(id, decision as "approved", note);
    case "professor":
      return reviewProfessorAction(id, decision as "verified", note);
    case "claim":
      return reviewClaimAction(id, decision as "approved", note);
    case "transcript":
      return reviewTranscriptAction(id, decision as "approved", note);
    case "report":
      return resolveReportAction(id, decision as "resolved", note, extra);
    case "copyright":
      return resolveCopyrightAction(id, decision as "resolved", note, extra);
  }
};

function useResult() {
  const t = useTranslations("admin.decision");
  return (res: ActionState) => {
    if (res.ok) toast.success(t("done"));
    else toast.error(t(`errors.${(res.error ?? "generic") as "generic"}`));
  };
}

/** A decision button that asks for an optional note before calling the server. */
export function DecisionButton({
  kind,
  id,
  decision,
  label,
  variant = "secondary",
  extraLabel,
}: {
  kind: Kind;
  id: string;
  decision: string;
  label: string;
  variant?: ButtonProps["variant"];
  extraLabel?: string;
}) {
  const t = useTranslations("admin.decision");
  const tc = useTranslations("common.actions");
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [extra, setExtra] = useState(false);
  const [pending, start] = useTransition();
  const show = useResult();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant={variant}>{label}</Button>
      </DialogTrigger>
      <DialogContent title={label} closeLabel={tc("close")}>
        <div className="space-y-3">
          <label htmlFor={`note-${id}-${decision}`} className="text-sm font-medium">{t("note")}</label>
          <Textarea id={`note-${id}-${decision}`} value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={1000} placeholder={t("notePlaceholder")} />
          {extraLabel ? (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={extra} onChange={(e) => setExtra(e.target.checked)} className="accent-[var(--color-primary)]" />
              {extraLabel}
            </label>
          ) : null}
          <div className="flex justify-end gap-2">
            <DialogClose asChild><Button variant="secondary">{tc("cancel")}</Button></DialogClose>
            <Button
              variant={variant === "danger" ? "danger" : "primary"}
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const res = await run(kind, id, decision, note, extra);
                  show(res);
                  if (res.ok) setOpen(false);
                })
              }
            >
              {t("confirm")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function UserControls({ userId, role, status, deletionRequested }: { userId: string; role: "student" | "professor" | "admin"; status: "active" | "suspended"; deletionRequested: boolean }) {
  const t = useTranslations("admin.users");
  const tr = useTranslations("common.roles");
  const tc = useTranslations("common.actions");
  const [pending, start] = useTransition();
  const show = useResult();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="sr-only" htmlFor={`role-${userId}`}>{t("changeRole")}</label>
      <Select
        id={`role-${userId}`}
        defaultValue={role}
        disabled={pending}
        className="h-8 w-auto py-0 text-xs"
        onChange={(e) => start(async () => show(await setUserRoleAction(userId, e.target.value as typeof role)))}
      >
        {(["student", "professor", "admin"] as const).map((r) => <option key={r} value={r}>{tr(r)}</option>)}
      </Select>
      <Button
        size="sm"
        variant={status === "active" ? "secondary" : "soft"}
        disabled={pending}
        onClick={() => start(async () => show(await setUserStatusAction(userId, status === "active" ? "suspended" : "active")))}
      >
        {status === "active" ? t("suspend") : t("reactivate")}
      </Button>
      {deletionRequested ? (
        <Dialog>
          <DialogTrigger asChild><Button size="sm" variant="danger">{t("completeDeletion")}</Button></DialogTrigger>
          <DialogContent title={t("completeDeletion")} description={t("completeDeletionBody")} closeLabel={tc("close")}>
            <div className="flex justify-end gap-2">
              <DialogClose asChild><Button variant="secondary">{tc("cancel")}</Button></DialogClose>
              <DialogClose asChild>
                <Button variant="danger" onClick={() => start(async () => show(await completeDeletionAction(userId)))}>{tc("delete")}</Button>
              </DialogClose>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}

export function RemoveGroupButton({ groupId, label }: { groupId: string; label: string }) {
  const [pending, start] = useTransition();
  const show = useResult();
  return (
    <Button size="sm" variant="ghost" className="text-danger" disabled={pending} onClick={() => start(async () => show(await removePrereqGroupAction(groupId)))}>
      {label}
    </Button>
  );
}
