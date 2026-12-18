"use client";
import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Localized file picker: the native control's text ("Choose File / No file
 * chosen") follows the browser language, not UNYDE's, so we render our own.
 */
export function FileInput({
  id,
  chooseLabel,
  emptyLabel,
  className,
  onChange,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> & { id: string; chooseLabel: string; emptyLabel: string }) {
  const [name, setName] = React.useState<string | null>(null);
  return (
    <div className={cn("flex items-center gap-3 rounded-md border border-border bg-surface p-1.5 focus-within:ring-2 focus-within:ring-primary/40", className)}>
      <input
        id={id}
        type="file"
        className="peer sr-only"
        onChange={(e) => {
          setName(e.target.files?.[0]?.name ?? null);
          onChange?.(e);
        }}
        {...props}
      />
      <label htmlFor={id} className="cursor-pointer rounded bg-primary-soft px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary hover:text-primary-foreground">
        {chooseLabel}
      </label>
      <span className="min-w-0 truncate text-sm text-muted" dir="auto">{name ?? emptyLabel}</span>
    </div>
  );
}
