"use client";
import { useActionState, useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { setLocaleAction, setThemeAction } from "@/actions/preferences";
import {
  cancelDeletionAction,
  changePasswordAction,
  removePushSubscriptionAction,
  requestDeletionAction,
  savePushSubscriptionAction,
  updatePreferencesAction,
} from "@/actions/profile";
import { initialState } from "@/actions/types";
import { SubmitButton } from "@/components/form-bits";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/input";
import { Alert } from "@/components/ui/misc";

const noopSubscribe = () => () => {};

export function AppearanceSettings() {
  const t = useTranslations("settings.appearance");
  const tl = useTranslations("common.language");
  const tt = useTranslations("common.theme");
  const locale = useLocale();
  const { theme, setTheme } = useTheme();
  // false during SSR and hydration, true afterwards (the theme is only known in the browser).
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [pending, start] = useTransition();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={t("language")} htmlFor="set-locale">
        <Select id="set-locale" value={locale} disabled={pending} onChange={(e) => start(() => setLocaleAction(e.target.value))}>
          <option value="ar" lang="ar">{tl("ar")}</option>
          <option value="en" lang="en">{tl("en")}</option>
        </Select>
      </Field>
      <Field label={t("theme")} htmlFor="set-theme">
        <Select
          id="set-theme"
          value={mounted ? (theme ?? "system") : "system"}
          onChange={(e) => {
            setTheme(e.target.value);
            void setThemeAction(e.target.value);
          }}
        >
          <option value="system">{tt("system")}</option>
          <option value="light">{tt("light")}</option>
          <option value="dark">{tt("dark")}</option>
        </Select>
      </Field>
    </div>
  );
}

type Prefs = { notifyEmail: boolean; notifyPush: boolean; aiLanguage: "auto" | "ar" | "en" };

export function PreferenceSettings({ initial, smtp, section }: { initial: Prefs; smtp: boolean; section: "ai" | "notifications" }) {
  const t = useTranslations("settings");
  const ta = useTranslations("ai.language");
  const [prefs, setPrefs] = useState(initial);
  const [pending, start] = useTransition();
  const save = (next: Prefs) => {
    setPrefs(next);
    start(async () => {
      const res = await updatePreferencesAction(next);
      if (res.ok) toast.success(t("notifications.saved"));
    });
  };
  if (section === "ai") {
    return (
      <Field label={t("ai.language")} htmlFor="ai-lang" hint={t("ai.languageHint")}>
        <Select id="ai-lang" value={prefs.aiLanguage} disabled={pending} onChange={(e) => save({ ...prefs, aiLanguage: e.target.value as Prefs["aiLanguage"] })}>
          <option value="auto">{ta("auto")}</option>
          <option value="ar">{ta("ar")}</option>
          <option value="en">{ta("en")}</option>
        </Select>
      </Field>
    );
  }
  return (
    <div className="space-y-3">
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" className="mt-1 accent-[var(--color-primary)]" checked={prefs.notifyEmail} disabled={pending} onChange={(e) => save({ ...prefs, notifyEmail: e.target.checked })} />
        <span>
          <span className="block font-medium">{t("notifications.email")}</span>
          <span className="text-muted">{t("notifications.emailHint")}</span>
          {!smtp ? <span className="mt-1 block text-xs text-warning">{t("notifications.emailNotConfigured")}</span> : null}
        </span>
      </label>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" className="mt-1 accent-[var(--color-primary)]" checked={prefs.notifyPush} disabled={pending} onChange={(e) => save({ ...prefs, notifyPush: e.target.checked })} />
        <span>
          <span className="block font-medium">{t("notifications.push")}</span>
          <span className="text-muted">{t("notifications.pushHint")}</span>
        </span>
      </label>
    </div>
  );
}

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

/** Subscribes THIS browser to web push (requires the service worker and VAPID keys). */
export function PushDevice({ vapidKey }: { vapidKey: string }) {
  const t = useTranslations("settings.notifications");
  // What this browser supports is known synchronously on the client; "loading" during SSR.
  const support = useSyncExternalStore(
    noopSubscribe,
    () => {
      if (!vapidKey) return "noconfig";
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) return "unsupported";
      if (Notification.permission === "denied") return "denied";
      return "ok";
    },
    () => "loading",
  );
  // Subscription status for this device (read asynchronously from the service worker).
  const [subState, setState] = useState<"loading" | "denied" | "on" | "off">("loading");
  const [pending, start] = useTransition();
  const subRef = useRef<PushSubscription | null>(null);

  useEffect(() => {
    if (support !== "ok") return;
    let active = true;
    navigator.serviceWorker.getRegistration().then(async (reg) => {
      const sub = await reg?.pushManager.getSubscription();
      if (!active) return;
      subRef.current = sub ?? null;
      setState(sub ? "on" : "off");
    });
    return () => {
      active = false;
    };
  }, [support]);

  const state = support === "ok" ? subState : support;
  if (state === "loading") return null;
  if (state === "noconfig") return <p className="text-xs text-muted">{t("pushNotConfigured")}</p>;
  if (state === "unsupported") return <p className="text-xs text-muted">{t("pushUnsupported")}</p>;
  if (state === "denied") return <p className="text-xs text-warning">{t("pushDenied")}</p>;

  return (
    <div className="flex flex-wrap items-center gap-3">
      {state === "on" ? <p className="text-xs text-success">{t("pushEnabled")}</p> : null}
      <Button
        size="sm"
        variant="secondary"
        disabled={pending}
        onClick={() =>
          start(async () => {
            if (state === "on" && subRef.current) {
              await removePushSubscriptionAction(subRef.current.endpoint);
              await subRef.current.unsubscribe();
              subRef.current = null;
              setState("off");
              return;
            }
            const permission = await Notification.requestPermission();
            if (permission !== "granted") return setState(permission === "denied" ? "denied" : "off");
            const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
            await navigator.serviceWorker.ready;
            const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(vapidKey) });
            await savePushSubscriptionAction(sub.toJSON());
            subRef.current = sub;
            setState("on");
          })
        }
      >
        {state === "on" ? t("pushDisable") : t("pushEnable")}
      </Button>
    </div>
  );
}

export function PasswordForm() {
  const t = useTranslations("settings.security");
  const ta = useTranslations("auth.errors");
  const tc = useTranslations("common");
  const [state, action] = useActionState(changePasswordAction, initialState);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) {
      toast.success(t("changed"));
      ref.current?.reset();
    }
  }, [state, t]);
  const fe = state.fieldErrors ?? {};
  const err = (k: string) => (fe[k] ? ta(fe[k] as "required") : undefined);
  return (
    <form ref={ref} action={action} className="grid gap-4 sm:max-w-md">
      {state.error ? <Alert tone="danger">{tc(`errors.${state.error === "rateLimited" ? "rateLimited" : "generic"}`)}</Alert> : null}
      <Field label={t("current")} htmlFor="currentPassword" error={err("currentPassword")}>
        <Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required dir="ltr" aria-describedby="currentPassword-error" />
      </Field>
      <Field label={t("new")} htmlFor="newPassword" error={err("newPassword")}>
        <Input id="newPassword" name="newPassword" type="password" autoComplete="new-password" minLength={8} required dir="ltr" aria-describedby="newPassword-error" />
      </Field>
      <Field label={t("confirm")} htmlFor="confirmPassword" error={err("confirmPassword")}>
        <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required dir="ltr" aria-describedby="confirmPassword-error" />
      </Field>
      <div><SubmitButton size="sm">{t("submit")}</SubmitButton></div>
    </form>
  );
}

export function DeletionRequest({ requestedAt }: { requestedAt: string | null }) {
  const t = useTranslations("settings.privacy");
  const tc = useTranslations("common");
  const [pending, start] = useTransition();
  if (requestedAt) {
    return (
      <div className="space-y-2">
        <Alert tone="warning">{t("deleteRequested", { date: new Date(requestedAt).toLocaleDateString() })}</Alert>
        <Button size="sm" variant="secondary" disabled={pending} onClick={() => start(async () => void (await cancelDeletionAction()))}>
          {t("cancelDeletion")}
        </Button>
      </div>
    );
  }
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" variant="danger">{t("deleteButton")}</Button>
      </DialogTrigger>
      <DialogContent title={t("deleteTitle")} description={t("deleteConfirm")} closeLabel={tc("actions.close")}>
        <div className="flex justify-end gap-2">
          <DialogClose asChild><Button variant="secondary">{tc("actions.cancel")}</Button></DialogClose>
          <DialogClose asChild>
            <Button variant="danger" disabled={pending} onClick={() => start(async () => void (await requestDeletionAction()))}>
              {t("deleteButton")}
            </Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
