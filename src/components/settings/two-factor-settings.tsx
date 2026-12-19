"use client";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import { confirmTwoFactorAction, disableTwoFactorAction, startTwoFactorSetupAction } from "@/actions/two-factor";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/misc";

type Setup = { qrSvg: string; secret: string; backupCodes: string[] };

export function TwoFactorSettings({ enabled }: { enabled: boolean }) {
  const t = useTranslations("settings.twoFactor");
  const ta = useTranslations("auth.errors");
  const router = useRouter();
  const [pending, start] = useTransition();
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState<Setup | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (enabled) {
    return (
      <div className="space-y-3">
        <p className="flex items-center gap-2 text-sm font-medium text-success"><ShieldCheck className="size-4" aria-hidden />{t("on")}</p>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await disableTwoFactorAction(password);
              if (!r.ok) return setError(ta(r.error ?? "generic"));
              setError(null);
              setPassword("");
              toast.success(t("disabled"));
              router.refresh();
            });
          }}
        >
          <Field label={t("password")} htmlFor="tf-disable-password">
            <Input id="tf-disable-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" required />
          </Field>
          <Button type="submit" variant="secondary" disabled={pending || !password}>{t("disable")}</Button>
        </form>
        {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
      </div>
    );
  }

  if (!setup) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted">{t("intro")}</p>
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await startTwoFactorSetupAction(password);
              if (!r.ok) return setError(ta(r.error));
              setError(null);
              setPassword("");
              setSetup({ qrSvg: r.qrSvg, secret: r.secret, backupCodes: r.backupCodes });
            });
          }}
        >
          <Field label={t("password")} htmlFor="tf-password">
            <Input id="tf-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" required />
          </Field>
          <Button type="submit" disabled={pending || !password}>{t("start")}</Button>
        </form>
        {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ol className="list-decimal space-y-1 ps-5 text-sm">
        <li>{t("step1")}</li>
        <li>{t("step2")}</li>
        <li>{t("step3")}</li>
      </ol>
      <div className="flex flex-wrap items-start gap-4">
        {/* Generated on the server from our own otpauth:// URI; shown as an image, never as HTML. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(setup.qrSvg)}`}
          alt={t("qrAlt")}
          width={176}
          height={176}
          className="rounded-lg border border-border bg-white p-2"
        />
        <div className="min-w-0 space-y-1 text-sm">
          <p className="text-muted">{t("manual")}</p>
          <code className="block break-all rounded bg-surface-2 px-2 py-1 font-mono text-xs" dir="ltr">{setup.secret}</code>
        </div>
      </div>
      <Alert tone="warning" title={t("backupTitle")}>
        <p className="mb-2">{t("backupBody")}</p>
        <ul className="grid grid-cols-2 gap-1 font-mono text-sm sm:grid-cols-5" dir="ltr">
          {setup.backupCodes.map((c) => <li key={c}>{c}</li>)}
        </ul>
      </Alert>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await confirmTwoFactorAction(code);
            if (!r.ok) return setError(ta(r.error ?? "codeInvalid"));
            setError(null);
            toast.success(t("enabled"));
            setSetup(null);
            router.refresh();
          });
        }}
      >
        <Field label={t("code")} htmlFor="tf-code">
          <Input id="tf-code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} dir="ltr" className="w-40 text-center font-mono tracking-widest" maxLength={8} required />
        </Field>
        <Button type="submit" disabled={pending || code.trim().length < 6}>{t("confirm")}</Button>
      </form>
      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
    </div>
  );
}
