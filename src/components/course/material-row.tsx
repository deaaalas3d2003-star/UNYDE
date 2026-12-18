import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { AlertTriangle, FileText, Lock, Presentation, FileType2, File } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export type MaterialRowData = {
  id: string;
  courseId: string;
  title: string;
  kind: "lecture" | "slides" | "notes" | "past_exam" | "practice" | "other";
  fileType: string;
  pageCount: number | null;
  locationUnit: string | null;
  status: "pending" | "approved" | "rejected" | "removed";
  visibility: "shared" | "private";
  extractionStatus: string;
  isDemo: boolean;
  mine: boolean;
  createdAt: Date;
  lectureNumber: number | null;
};

const icons: Record<string, typeof File> = { pdf: FileText, pptx: Presentation, docx: FileType2, txt: File };

export function MaterialRow({ m }: { m: MaterialRowData }) {
  const t = useTranslations("course.materials");
  const tc = useTranslations("common");
  const format = useFormatter();
  const Icon = icons[m.fileType] ?? File;
  const unitKey = m.locationUnit === "slide" ? "slides" : m.locationUnit === "section" ? "sections" : "pages";
  return (
    <li>
      <Link
        href={`/courses/${m.courseId}/materials/${m.id}`}
        className="flex items-start gap-3 rounded-lg border border-border bg-surface p-3.5 transition hover:border-primary/50 hover:shadow-card"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-primary-soft text-primary">
          <Icon className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1 space-y-1">
          <span className="block font-medium leading-snug">{m.title}</span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <span>{t(`kind.${m.kind}`)}</span>
            {m.lectureNumber ? <span>{t("lecture", { n: m.lectureNumber })}</span> : null}
            <span className="uppercase" dir="ltr">{m.fileType}</span>
            {m.pageCount ? <span>{t(unitKey, { count: m.pageCount })}</span> : null}
            <span>{t("uploadedOn", { date: format.dateTime(m.createdAt, { dateStyle: "medium" }) })}</span>
          </span>
          <span className="flex flex-wrap gap-1.5 pt-0.5">
            {m.isDemo ? <Badge tone="warning">{tc("demo.badge")}</Badge> : null}
            {m.mine ? <Badge tone="outline">{t("yours")}</Badge> : null}
            {m.visibility === "private" ? (
              <Badge tone="neutral"><Lock aria-hidden />{t("visibility.private")}</Badge>
            ) : m.status !== "approved" ? (
              <Badge tone={m.status === "pending" ? "warning" : "danger"}>{tc(`status.${m.status}`)}</Badge>
            ) : null}
            {m.extractionStatus === "failed" ? (
              <Badge tone="danger"><AlertTriangle aria-hidden />{t("extractionFailed")}</Badge>
            ) : null}
          </span>
        </span>
      </Link>
    </li>
  );
}
