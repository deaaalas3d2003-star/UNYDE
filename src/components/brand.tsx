import { cn } from "@/lib/utils";

/** UNYDE mark: a "U" arc cradling a spark — the university holding intelligence. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-8", className)}>
      <defs>
        <linearGradient id="unyde-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5546E8" />
          <stop offset="1" stopColor="#8174F2" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="#101B36" />
      <path d="M9.5 9v7.5a6.5 6.5 0 0 0 13 0V9" fill="none" stroke="url(#unyde-g)" strokeWidth="3" strokeLinecap="round" />
      <path d="M16 6.5l1.1 2.4 2.4 1.1-2.4 1.1L16 13.5l-1.1-2.4-2.4-1.1 2.4-1.1z" fill="#fff" />
    </svg>
  );
}

/** The brand name is always "UNYDE", in Latin letters, in every locale. */
export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)} dir="ltr">
      <LogoMark />
      {compact ? null : <span className="font-[Inter_Variable] text-lg font-semibold tracking-[0.18em]">UNYDE</span>}
    </span>
  );
}
