import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { SignInForm } from "@/components/auth/sign-in-form";
import { getCurrentUser, homePathFor } from "@/lib/session";

export async function generateMetadata() {
  const t = await getTranslations("auth.signIn");
  return { title: t("submit") };
}

export default async function SignInPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.onboardingCompleted ? homePathFor(user.role) : "/onboarding");
  const t = await getTranslations("auth.signIn");
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-sm text-muted">{t("subtitle")}</p>
      </div>
      <SignInForm />
      <p className="text-center text-sm text-muted">
        {t("noAccount")}{" "}
        <Link href="/sign-up" className="font-medium text-primary hover:underline">
          {t("createAccount")}
        </Link>
      </p>
    </div>
  );
}
