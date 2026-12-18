import { CheckCircle2, CircleDot, Lock, PlayCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { CourseState } from "@/lib/academic/engine";

export const stateStyles: Record<CourseState, { tone: "success" | "primary" | "warning" | "neutral"; Icon: typeof Lock; ring: string }> = {
  completed: { tone: "success", Icon: CheckCircle2, ring: "border-success/40 bg-success-soft/40" },
  in_progress: { tone: "warning", Icon: PlayCircle, ring: "border-warning/40 bg-warning-soft/40" },
  available: { tone: "primary", Icon: CircleDot, ring: "border-primary/40 bg-surface" },
  locked: { tone: "neutral", Icon: Lock, ring: "border-border bg-surface-2/60" },
};

export function CourseStateBadge({ state }: { state: CourseState }) {
  const t = useTranslations("student.state");
  const s = stateStyles[state];
  return (
    <Badge tone={s.tone}>
      <s.Icon aria-hidden />
      {t(state)}
    </Badge>
  );
}
