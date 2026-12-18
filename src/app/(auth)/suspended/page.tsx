import { getTranslations } from "next-intl/server";
import { Alert } from "@/components/ui/misc";
import { signOutAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";

export default async function SuspendedPage() {
  const t = await getTranslations();
  return (
    <div className="space-y-4">
      <Alert tone="danger" title={t("auth.suspended.title")}>{t("auth.suspended.body")}</Alert>
      <form action={signOutAction}>
        <Button variant="secondary" type="submit">{t("common.nav.signOut")}</Button>
      </form>
    </div>
  );
}
