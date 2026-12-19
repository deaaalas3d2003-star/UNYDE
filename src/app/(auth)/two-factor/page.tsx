import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { TwoFactorForm } from "@/components/auth/two-factor-form";
import { getCurrentUser, homePathFor } from "@/lib/session";

export async function generateMetadata() {
  const t = await getTranslations("auth.twoFactor");
  return { title: t("title") };
}

/** Second sign-in step. Reached only right after a correct password (short-lived signed cookie). */
export default async function TwoFactorPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.onboardingCompleted ? homePathFor(user.role) : "/onboarding");
  const pending = (await cookies()).getAll().some((c) => c.name.endsWith("better-auth.two_factor"));
  if (!pending) redirect("/sign-in");
  const t = await getTranslations("auth.twoFactor");
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted">{t("subtitle")}</p>
      </div>
      <TwoFactorForm />
      <p className="text-center text-sm">
        <Link href="/sign-in" className="text-muted hover:text-foreground hover:underline">{t("back")}</Link>
      </p>
    </div>
  );
}
