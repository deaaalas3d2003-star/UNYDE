import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { MessageSquare } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getCourseForUser } from "@/lib/courses/queries";
import { getThreadMessages, listThreads, usedToday } from "@/lib/ai/chat";
import { getDailyLimit } from "@/lib/settings";
import { features } from "@/lib/env";
import { ChatPanel, NewChatButton, type ChatMessageView } from "@/components/ai/chat-panel";
import { cn } from "@/lib/utils";

export async function generateMetadata() {
  const t = await getTranslations("ai");
  return { title: t("title") };
}

export default async function ChatPage({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ thread?: string }>;
}) {
  const { courseId } = await params;
  const { thread } = await searchParams;
  const user = await requireUser();
  const course = await getCourseForUser(user, courseId);
  if (!course) notFound();
  const t = await getTranslations("ai");
  const format = await getFormatter();

  const threads = await listThreads(user.id, course.id);
  let messages: ChatMessageView[] = [];
  let threadId: string | null = null;
  if (thread && /^[0-9a-f-]{36}$/i.test(thread)) {
    const data = await getThreadMessages(user.id, thread);
    if (data && data.thread.courseId === course.id) {
      threadId = data.thread.id;
      messages = data.messages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        citations: m.citations,
        outcome: m.outcome,
        mode: m.mode,
      }));
    }
  }
  const limit = await getDailyLimit();
  const remaining = Math.max(0, limit - (await usedToday(user.id)));

  return (
    <div className="grid gap-5 lg:grid-cols-[240px_1fr]">
      <aside className="order-2 space-y-3 lg:order-1">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">{t("history")}</h2>
          <NewChatButton courseId={course.id} />
        </div>
        {threads.length === 0 ? (
          <p className="text-sm text-muted">{t("noHistory")}</p>
        ) : (
          <ul className="space-y-1">
            {threads.map((th) => (
              <li key={th.id}>
                <Link
                  href={`/courses/${course.id}/chat?thread=${th.id}`}
                  aria-current={th.id === threadId ? "page" : undefined}
                  className={cn(
                    "flex items-start gap-2 rounded-md px-2.5 py-2 text-sm transition",
                    th.id === threadId ? "bg-primary-soft text-foreground" : "text-muted hover:bg-surface-2 hover:text-foreground",
                  )}
                >
                  <MessageSquare className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  <span className="min-w-0">
                    <span className="block truncate" dir="auto">{th.title}</span>
                    <span className="text-[11px] opacity-70">{format.relativeTime(th.updatedAt)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </aside>
      <div className="order-1 lg:order-2">
        <ChatPanel
          key={threadId ?? "new"}
          courseId={course.id}
          threadId={threadId}
          initialMessages={messages}
          remaining={remaining}
          limit={limit}
          liveAI={features.liveAI}
        />
      </div>
    </div>
  );
}
