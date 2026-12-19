"use client";

import { useEffect, useRef, useState } from "react";
import { site, socialById } from "@/config/site";
import { fill, type Dictionary } from "@/i18n";
import { LIMITS, normalize, validate, type Field, type FieldError } from "@/lib/contact";

const now = () => Date.now();

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "success" }
  | { kind: "error"; message: string };

export function ContactForm({ t, configured }: { t: Dictionary["contact"]["form"]; configured: boolean }) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [errors, setErrors] = useState<Partial<Record<Field, FieldError>>>({});
  const startedAt = useRef<number>(0);
  const formRef = useRef<HTMLFormElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    startedAt.current = now();
  }, []);

  function message(err: FieldError) {
    switch (err.code) {
      case "required":
        return t.required;
      case "invalidEmail":
        return t.invalidEmail;
      case "tooShort":
        return fill(t.tooShort, { min: err.min });
      case "tooLong":
        return fill(t.tooLong, { max: err.max });
    }
  }

  function readForm() {
    const data = Object.fromEntries(new FormData(formRef.current!).entries());
    return { data, input: normalize(data) };
  }

  // Re-check a field while the visitor corrects it (not on blur: removing the
  // message on blur shifts the layout under a click on the submit button).
  function onInput(field: Field) {
    if (!errors[field]) return;
    const { input } = readForm();
    const next = validate(input);
    setErrors((e) => ({ ...e, [field]: next[field] }));
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status.kind === "sending") return;
    const { data, input } = readForm();
    const found = validate(input);
    setErrors(found);
    const firstInvalid = (Object.keys(found) as Field[])[0];
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }

    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, company: data.company ?? "", startedAt: startedAt.current }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.ok) {
        setStatus({ kind: "success" });
        formRef.current?.reset();
        startedAt.current = now();
      } else if (res.status === 400 && body.fields) {
        setErrors(body.fields);
        setStatus({ kind: "idle" });
      } else if (res.status === 429) {
        setStatus({ kind: "error", message: t.rateLimited });
      } else if (res.status === 503) {
        setStatus({ kind: "error", message: t.notConfigured });
      } else {
        setStatus({ kind: "error", message: t.error });
      }
    } catch {
      setStatus({ kind: "error", message: t.error });
    }
    requestAnimationFrame(() => statusRef.current?.focus());
  }

  const field = (name: Field, label: string, type: "text" | "email" | "textarea", autoComplete?: string) => {
    const err = errors[name];
    const id = `contact-${name}`;
    const errId = `${id}-error`;
    const common = {
      id,
      name,
      autoComplete,
      required: true,
      maxLength: LIMITS[name].max,
      "aria-invalid": err ? true : undefined,
      "aria-describedby": err ? errId : undefined,
      onInput: () => onInput(name),
      disabled: !configured,
    };
    return (
      <div className="field" data-invalid={!!err}>
        <label htmlFor={id}>{label}</label>
        {type === "textarea" ? <textarea {...common} rows={6} /> : <input type={type} {...common} />}
        {err && (
          <span id={errId} className="field__error">
            {message(err)}
          </span>
        )}
      </div>
    );
  };

  const whatsapp = socialById("whatsapp");

  return (
    <form ref={formRef} className="form" noValidate onSubmit={onSubmit} aria-describedby="contact-form-status">
      {!configured && (
        <div className="form__status" data-kind="info">
          {t.notConfigured}{" "}
          <a href={`mailto:${site.email}`} style={{ textDecoration: "underline" }} className="latin">
            {site.email}
          </a>
          {whatsapp && (
            <>
              {" · "}
              <a href={whatsapp.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>
                WhatsApp
              </a>
            </>
          )}
        </div>
      )}
      <div className="form__row">
        {field("name", t.name, "text", "name")}
        {field("email", t.email, "email", "email")}
      </div>
      {field("subject", t.subject, "text", "off")}
      {field("message", t.message, "textarea", "off")}

      {/* Honeypot: hidden from people and assistive tech, tempting to bots. */}
      <div className="hp" aria-hidden="true">
        <label htmlFor="contact-company">Company</label>
        <input id="contact-company" name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div id="contact-form-status" ref={statusRef} tabIndex={-1} aria-live="polite" style={{ outline: "none" }}>
        {status.kind === "success" && (
          <div className="form__status" data-kind="success">
            {t.success}
          </div>
        )}
        {status.kind === "error" && (
          <div className="form__status" data-kind="error">
            {status.message}
          </div>
        )}
      </div>

      <div className="form__foot">
        <p>{t.privacy}</p>
        <button type="submit" className="btn btn--primary" disabled={!configured || status.kind === "sending"}>
          {status.kind === "sending" ? (
            <>
              <span className="spinner" aria-hidden="true" />
              {t.sending}
            </>
          ) : (
            t.send
          )}
        </button>
      </div>
    </form>
  );
}
