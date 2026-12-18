import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { env } from "@/lib/env";
import { getCurrentUser, homePathFor } from "@/lib/session";

export async function generateMetadata() {
  const t = await getTranslations("auth.signUp");
  return { title: t("submit") };
}

export default async function SignUpPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.onboardingCompleted ? homePathFor(user.role) : "/onboarding");
  const t = await getTranslations("auth.signUp");
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
      <SignUpForm professorDomains={env.PROFESSOR_EMAIL_DOMAINS.split(",").map((d) => `@${d.trim()}`).join(", ")} />
      <p className="text-center text-sm text-muted">
        {t("haveAccount")}{" "}
        <Link href="/sign-in" className="font-medium text-primary hover:underline">
          {t("signIn")}
        </Link>
      </p>
    </div>
  );
}
