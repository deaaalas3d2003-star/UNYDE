import Link from "next/link";
import { eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { LogOut } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { env, features } from "@/lib/env";
import { TwoFactorSettings } from "@/components/settings/two-factor-settings";
import { signOutAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { AppearanceSettings, DeletionRequest, PasswordForm, PreferenceSettings, PushDevice } from "@/components/settings/settings-forms";

export async function generateMetadata() {
  const t = await getTranslations("settings");
  return { title: t("title") };
}

export default async function SettingsPage() {
  const user = await requireUser({ allowIncompleteOnboarding: true });
  const t = await getTranslations("settings");
  const profile = await db.query.studentProfiles.findFirst({ where: eq(schema.studentProfiles.userId, user.id) });
  const full = await db.query.user.findFirst({ where: eq(schema.user.id, user.id), columns: { deletionRequestedAt: true } });
  const prefs = {
    notifyEmail: profile?.notifyEmail ?? true,
    notifyPush: profile?.notifyPush ?? true,
    aiLanguage: profile?.aiLanguage ?? "auto",
  } as const;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t("title")} />
      <Card>
        <CardHeader><CardTitle>{t("appearance.title")}</CardTitle></CardHeader>
        <CardContent><AppearanceSettings /></CardContent>
      </Card>
      {user.role === "student" ? (
        <Card>
          <CardHeader><CardTitle>{t("ai.title")}</CardTitle></CardHeader>
          <CardContent><PreferenceSettings initial={prefs} smtp={features.smtp} section="ai" /></CardContent>
        </Card>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>{t("notifications.title")}</CardTitle>
          <CardDescription>{t("notifications.description")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <PreferenceSettings initial={prefs} smtp={features.smtp} section="notifications" />
          <PushDevice vapidKey={features.push ? env.NEXT_PUBLIC_VAPID_PUBLIC_KEY : ""} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>{t("security.title")}</CardTitle></CardHeader>
        <CardContent><PasswordForm /></CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t("twoFactor.title")}</CardTitle>
          <CardDescription>{t("twoFactor.description")}</CardDescription>
        </CardHeader>
        <CardContent><TwoFactorSettings enabled={user.twoFactorEnabled} /></CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t("privacy.title")}</CardTitle>
          <CardDescription>{t("privacy.body")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Link href="/privacy" className="text-sm text-primary hover:underline">{t("privacy.policy")}</Link>
          {user.role !== "admin" ? (
            <div className="space-y-2 border-t border-border pt-4">
              <p className="font-medium">{t("privacy.deleteTitle")}</p>
              <p className="text-sm text-muted">{t("privacy.deleteBody")}</p>
              <DeletionRequest requestedAt={full?.deletionRequestedAt?.toISOString() ?? null} />
            </div>
          ) : null}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>{t("session.title")}</CardTitle></CardHeader>
        <CardContent>
          <form action={signOutAction}>
            <Button type="submit" variant="secondary"><LogOut className="rtl-flip" aria-hidden />{t("session.signOut")}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
