"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useTransition } from "react";
import {
  Bell, BookOpen, BadgeCheck, Bot, ClipboardList, Copyright, FileCheck2, Flag, GitBranch, GraduationCap,
  Home, Languages, LogOut, Mail, Menu, Moon, ScrollText, Search, Settings, Sun, Upload, User, Users,
} from "lucide-react";
import { Logo } from "@/components/brand";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogTrigger, SheetContent, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dialog";
import { setLocaleAction, setThemeAction } from "@/actions/preferences";
import { signOutAction } from "@/actions/auth";
import { cn } from "@/lib/utils";
import type { NavItem } from "./nav-config";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  home: Home, plan: GitBranch, search: Search, upload: Upload, user: User, claims: ClipboardList, moderation: FileCheck2,
  badge: BadgeCheck, transcript: GraduationCap, flag: Flag, copyright: Copyright, users: Users, academic: BookOpen,
  ai: Bot, audit: ScrollText, mail: Mail,
};

type ShellProps = {
  children: React.ReactNode;
  nav: NavItem[];
  bottomNav?: string[];
  user: { name: string; role: "student" | "professor" | "admin"; identifier: string; isDemo: boolean };
  unread: number;
  locale: "ar" | "en";
};

function isActive(pathname: string, item: NavItem) {
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function NavLinks({ nav, pathname, onNavigate }: { nav: NavItem[]; pathname: string; onNavigate?: () => void }) {
  const t = useTranslations("common.nav");
  return (
    <ul className="space-y-0.5">
      {nav.map((item) => {
        const Icon = ICONS[item.icon] ?? Home;
        const active = isActive(pathname, item);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                active ? "bg-primary-soft text-primary" : "text-muted hover:bg-surface-2 hover:text-foreground",
              )}
            >
              <Icon className="size-4 shrink-0" />
              {t(item.key)}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function AppShell({ children, nav, bottomNav, user, unread, locale }: ShellProps) {
  const pathname = usePathname();
  const t = useTranslations("common");
  const { setTheme, resolvedTheme } = useTheme();
  const [, start] = useTransition();
  const bottomItems = bottomNav ? nav.filter((n) => bottomNav.includes(n.href)) : [];

  const userMenu = (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2 rounded-full p-0.5 hover:bg-surface-2" aria-label={t("nav.profile")}>
        <span className="grid size-8 place-items-center rounded-full bg-navy text-xs font-semibold text-white" aria-hidden>
          {user.name.trim().charAt(0).toUpperCase()}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuLabel>
          <span className="block font-medium text-foreground">{user.name}</span>
          <span dir="ltr" className="block">{user.identifier}</span>
          <span className="mt-1 flex gap-1">
            <Badge tone="primary">{t(`roles.${user.role}`)}</Badge>
            {user.isDemo ? <Badge tone="warning">{t("demo.account")}</Badge> : null}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {user.role === "student" ? (
          <DropdownMenuItem asChild><Link href="/profile"><User />{t("nav.profile")}</Link></DropdownMenuItem>
        ) : null}
        <DropdownMenuItem asChild><Link href="/settings"><Settings />{t("nav.settings")}</Link></DropdownMenuItem>
        <DropdownMenuItem onSelect={() => start(() => setLocaleAction(locale === "ar" ? "en" : "ar"))}>
          <Languages />{t(`language.${locale === "ar" ? "en" : "ar"}`)}
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => {
            const next = resolvedTheme === "dark" ? "light" : "dark";
            setTheme(next);
            start(() => setThemeAction(next));
          }}
        >
          {resolvedTheme === "dark" ? <Sun /> : <Moon />}
          {t(`theme.${resolvedTheme === "dark" ? "light" : "dark"}`)}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => start(() => signOutAction())}>
          <LogOut />{t("nav.signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:shadow-raised">
        {t("nav.skipToContent")}
      </a>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-e border-border bg-surface px-3 py-4 lg:flex">
        <Link href={nav[0].href} className="mb-6 px-2"><Logo /></Link>
        <nav aria-label={t("nav.mainNav")} className="flex-1 overflow-y-auto">
          <NavLinks nav={nav} pathname={pathname} />
        </nav>
        <Link href="/settings" className={cn("mt-2 flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium", pathname === "/settings" ? "bg-primary-soft text-primary" : "text-muted hover:bg-surface-2")}>
          <Settings className="size-4" />{t("nav.settings")}
        </Link>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-border bg-background/85 px-4 backdrop-blur">
          <div className="flex items-center gap-2 lg:hidden">
            {!bottomNav ? (
              <Dialog>
                <DialogTrigger className="rounded-md p-2 hover:bg-surface-2" aria-label={t("nav.menu")}>
                  <Menu className="size-5" />
                </DialogTrigger>
                <SheetContent title={t("nav.menu")} closeLabel={t("actions.close")}>
                  <div className="mb-6 px-2"><Logo /></div>
                  <nav aria-label={t("nav.mainNav")}><NavLinks nav={nav} pathname={pathname} /></nav>
                </SheetContent>
              </Dialog>
            ) : null}
            <Link href={nav[0].href}><Logo compact /></Link>
          </div>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-1">
            <Link href="/notifications" className="relative rounded-md p-2 text-muted hover:bg-surface-2 hover:text-foreground" aria-label={`${t("nav.notifications")}${unread ? ` (${unread})` : ""}`}>
              <Bell className="size-5" />
              {unread > 0 ? (
                <span className="absolute end-1 top-1 grid min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              ) : null}
            </Link>
            {userMenu}
          </div>
        </header>

        <main id="main" className={cn("mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:py-8", bottomNav && "pb-24 lg:pb-8")}>
          {children}
        </main>
      </div>

      {/* Mobile bottom navigation (students) */}
      {bottomNav ? (
        <nav aria-label={t("nav.mainNav")} className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
          <ul className="grid grid-cols-4">
            {bottomItems.map((item) => {
              const Icon = ICONS[item.icon] ?? Home;
              const active = isActive(pathname, item);
              return (
                <li key={item.href}>
                  <Link href={item.href} aria-current={active ? "page" : undefined} className={cn("flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium", active ? "text-primary" : "text-muted")}>
                    <Icon className="size-5" />
                    {t(`nav.${item.key}`)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
