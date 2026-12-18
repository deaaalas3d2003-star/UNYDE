"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { BookOpen, ClipboardCheck, FileText, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function CourseTabs({ courseId, showPractice }: { courseId: string; showPractice: boolean }) {
  const t = useTranslations("course.tabs");
  const pathname = usePathname();
  const base = `/courses/${courseId}`;
  const tabs = [
    { href: base, key: "overview", Icon: BookOpen, exact: true },
    { href: `${base}/chat`, key: "chat", Icon: Sparkles },
    { href: `${base}/materials`, key: "materials", Icon: FileText },
    ...(showPractice ? [{ href: `${base}/practice`, key: "practice", Icon: ClipboardCheck }] : []),
  ] as const;
  return (
    <nav aria-label={t("overview")} className="-mx-1 overflow-x-auto">
      <ul className="flex min-w-max gap-1 border-b border-border px-1">
        {tabs.map((tab) => {
          const active = "exact" in tab && tab.exact ? pathname === tab.href : pathname.startsWith(tab.href);
          return (
            <li key={tab.key}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
                  active ? "border-primary text-foreground" : "border-transparent text-muted hover:text-foreground",
                )}
              >
                <tab.Icon className="size-4" aria-hidden />
                {t(tab.key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
