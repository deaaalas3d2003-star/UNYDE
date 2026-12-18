import { and, eq, isNull, sql } from "drizzle-orm";
import { getLocale } from "next-intl/server";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/session";
import { AppShell } from "@/components/shell/app-shell";
import { adminNav, professorNav, studentBottomNav, studentNav } from "@/components/shell/nav-config";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const locale = (await getLocale()) as "ar" | "en";
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.notifications)
    .where(and(eq(schema.notifications.userId, user.id), isNull(schema.notifications.readAt)));
  const demo = await db.query.user.findFirst({ where: eq(schema.user.id, user.id), columns: { isDemoAccount: true } });
  const nav = user.role === "admin" ? adminNav : user.role === "professor" ? professorNav : studentNav;
  return (
    <AppShell
      nav={nav}
      bottomNav={user.role === "student" ? studentBottomNav : undefined}
      user={{ name: user.name, role: user.role, identifier: user.username ?? user.email, isDemo: Boolean(demo?.isDemoAccount) }}
      unread={n}
      locale={locale}
    >
      {children}
    </AppShell>
  );
}
