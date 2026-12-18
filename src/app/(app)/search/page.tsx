import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { BookOpen, FileText, Search } from "lucide-react";
import { requireUser } from "@/lib/session";
import { search } from "@/lib/search";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { pickName } from "@/lib/utils";

export async function generateMetadata() {
  const t = await getTranslations("student.search");
  return { title: t("title") };
}

function Highlight({ text, q }: { text: string; q: string }) {
  const at = text.toLocaleLowerCase().indexOf(q.toLocaleLowerCase());
  if (!q || at === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded bg-warning-soft px-0.5 text-foreground">{text.slice(at, at + q.length)}</mark>
      {text.slice(at + q.length)}
    </>
  );
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser();
  const { q = "" } = await searchParams;
  const query = q.trim().slice(0, 100);
  const t = await getTranslations("student.search");
  const ta = await getTranslations("ai");
  const tc = await getTranslations("common");
  const locale = await getLocale();
  const results = await search(user, query);
  const none = query.length >= 2 && results.courses.length === 0 && results.materials.length === 0;

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("hint")} />
      <form role="search" action="/search" className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input name="q" type="search" defaultValue={query} placeholder={t("placeholder")} aria-label={t("label")} className="ps-9" autoFocus dir="auto" maxLength={100} />
        </div>
        <Button type="submit">{tc("actions.search")}</Button>
      </form>

      {none ? <EmptyState icon={<Search />} title={t("noResults", { q: query })} /> : null}

      {results.courses.length > 0 ? (
        <section aria-labelledby="sr-courses" className="space-y-2">
          <h2 id="sr-courses" className="text-sm font-semibold text-muted">{t("courses")}</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {results.courses.map((c) => (
              <li key={c.id}>
                <Link href={`/courses/${c.id}`} className="flex items-center gap-3 rounded-lg border border-border bg-surface p-3 hover:border-primary/50">
                  <BookOpen className="size-5 text-primary" aria-hidden />
                  <span className="min-w-0">
                    <span className="block font-medium"><Highlight text={pickName(c, locale)} q={query} /></span>
                    <span className="font-mono text-xs text-muted" dir="ltr"><Highlight text={c.code} q={query} /></span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {results.materials.length > 0 ? (
        <section aria-labelledby="sr-materials" className="space-y-2">
          <h2 id="sr-materials" className="text-sm font-semibold text-muted">{t("materials")}</h2>
          <ul className="space-y-2">
            {results.materials.map((m) => (
              <li key={`${m.materialId}-${m.pageNumber}`}>
                <Link
                  href={`/courses/${m.courseId}/materials/${m.materialId}?loc=${m.pageNumber}#loc-${m.pageNumber}`}
                  className="block space-y-1 rounded-lg border border-border bg-surface p-3 hover:border-primary/50"
                >
                  <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    <FileText className="size-4 text-primary" aria-hidden />
                    <span dir="auto"><Highlight text={m.title} q={query} /></span>
                    <span className="font-mono text-xs text-muted" dir="ltr">{m.courseCode}</span>
                    <span className="text-xs text-muted">· {ta(`location.${m.locationUnit}`, { n: m.pageNumber })}</span>
                  </span>
                  <span className="block text-sm leading-6 text-muted" dir="auto"><Highlight text={m.snippet} q={query} /></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
