import { sql } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/db";
import { requireUser } from "@/lib/session";
import { env, features } from "@/lib/env";
import { getDailyLimit } from "@/lib/settings";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, PageHeader, StatCard } from "@/components/ui/misc";
import { LimitForm } from "@/components/admin/limit-form";

export async function generateMetadata() {
  const t = await getTranslations("admin.ai");
  return { title: t("title") };
}

export default async function AiAdmin() {
  await requireUser({ roles: ["admin"] });
  const t = await getTranslations("admin.ai");
  const locale = await getLocale();
  const nf = new Intl.NumberFormat(locale);
  const usd = new Intl.NumberFormat(locale, { style: "currency", currency: "USD", maximumFractionDigits: 4 });
  const [totals] = (await db.execute(sql`
    SELECT count(*)::int AS requests, coalesce(sum(input_tokens),0)::bigint AS tin, coalesce(sum(output_tokens),0)::bigint AS tout, coalesce(sum(cost_micros),0)::bigint AS cost
    FROM ai_usage WHERE created_at >= now() - interval '30 days'`)) as unknown as { requests: number; tin: string; tout: string; cost: string }[];
  const days = (await db.execute(sql`
    SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS day, count(*)::int AS n, coalesce(sum(cost_micros),0)::bigint AS cost
    FROM ai_usage WHERE created_at >= now() - interval '30 days' GROUP BY 1 ORDER BY 1 DESC LIMIT 14`)) as unknown as { day: string; n: number; cost: string }[];
  const outcomes = (await db.execute(sql`
    SELECT outcome, count(*)::int AS n FROM chat_messages
    WHERE role = 'assistant' AND created_at >= now() - interval '30 days' AND outcome IS NOT NULL GROUP BY outcome ORDER BY n DESC`)) as unknown as { outcome: "answered"; n: number }[];
  const limit = await getDailyLimit();

  return (
    <div className="space-y-6">
      <PageHeader title={t("title")} description={t("subtitle")} />
      <Card>
        <CardHeader><CardTitle>{t("status")}</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {features.liveAI ? <Alert tone="success">{t("live", { model: env.AI_MODEL, effort: env.AI_EFFORT })}</Alert> : <Alert tone="warning">{t("demo")}</Alert>}
          <LimitForm value={limit} />
        </CardContent>
      </Card>
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-muted">{t("usage")}</h2>
        <div className="grid gap-3 sm:grid-cols-4">
          <StatCard label={t("requests")} value={nf.format(totals.requests)} />
          <StatCard label={t("tokensIn")} value={nf.format(Number(totals.tin))} />
          <StatCard label={t("tokensOut")} value={nf.format(Number(totals.tout))} />
          <StatCard label={t("cost")} value={usd.format(Number(totals.cost) / 1e6)} hint={t("costHint")} />
        </div>
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>{t("byDay")}</CardTitle></CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-border">
                {days.map((d) => (
                  <tr key={d.day}><td className="py-1.5" dir="ltr">{d.day}</td><td className="py-1.5 text-end">{nf.format(d.n)}</td><td className="py-1.5 text-end text-muted">{usd.format(Number(d.cost) / 1e6)}</td></tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>{t("outcomes")}</CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-1.5 text-sm">
              {outcomes.map((o) => (
                <li key={o.outcome} className="flex justify-between"><span>{t(`outcome.${o.outcome}`)}</span><span>{nf.format(o.n)}</span></li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
