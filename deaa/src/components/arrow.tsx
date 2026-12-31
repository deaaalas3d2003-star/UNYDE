/** Right-pointing arrow; mirrored automatically in RTL through the parent's class. */
export function Arrow({ className, diagonal = false, size = 18 }: { className?: string; diagonal?: boolean; size?: number }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {diagonal ? <path d="M7 17 17 7M8 7h9v9" /> : <path d="M4 12h16m-6-6 6 6-6 6" />}
    </svg>
  );
}
