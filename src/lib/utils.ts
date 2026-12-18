import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatBytes(bytes: number, locale: string) {
  const units = ["B", "KB", "MB", "GB"];
  let i = 0;
  let n = bytes;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(n)} ${units[i]}`;
}

/** Pick the localized field of a bilingual record. */
export function pickName<T extends { nameAr: string; nameEn: string }>(row: T, locale: string) {
  return locale === "ar" ? row.nameAr : row.nameEn;
}
export function pickDesc(row: { descriptionAr: string | null; descriptionEn: string | null }, locale: string) {
  return (locale === "ar" ? row.descriptionAr : row.descriptionEn) ?? row.descriptionEn ?? row.descriptionAr ?? "";
}
