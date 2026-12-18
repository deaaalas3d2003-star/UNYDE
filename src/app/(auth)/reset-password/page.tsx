import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ResetPasswordForm } from "@/components/auth/password-forms";
import { Alert } from "@/components/ui/misc";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token, error } = await searchParams;
  const t = await getTranslations("auth");
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("reset.title")}</h1>
      {!token || error ? (
        <Alert tone="danger" title={t("reset.invalidLink")}>
          <Link href="/forgot-password">{t("forgot.submit")}</Link>
        </Alert>
      ) : (
        <ResetPasswordForm token={token} />
      )}
    </div>
  );
}
