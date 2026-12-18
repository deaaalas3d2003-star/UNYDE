"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteOwnMaterialAction } from "@/actions/materials";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";

export function DeleteOwnMaterial({ materialId, redirectTo }: { materialId: string; redirectTo: string }) {
  const tc = useTranslations("common");
  const t = useTranslations("student.uploads");
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-danger">
          <Trash2 aria-hidden />
          {tc("actions.delete")}
        </Button>
      </DialogTrigger>
      <DialogContent title={t("deleteTitle")} description={t("deleteBody")} closeLabel={tc("actions.close")}>
        <div className="flex justify-end gap-2">
          <DialogClose asChild>
            <Button variant="secondary">{tc("actions.cancel")}</Button>
          </DialogClose>
          <Button
            variant="danger"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const res = await deleteOwnMaterialAction(materialId);
                if (res.ok) {
                  toast.success(t("deleted"));
                  router.push(redirectTo);
                } else toast.error(tc("errors.forbidden"));
              })
            }
          >
            {tc("actions.delete")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
