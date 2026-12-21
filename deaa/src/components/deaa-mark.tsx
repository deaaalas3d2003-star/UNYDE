/**
 * The "deaa" logo: round lowercase letters in one weight that run into
 * each other. With `cut`, each letter is laid over the one before with a
 * thin cut of the background colour (--mark-cut), so the overlaps read
 * like folded paper, as on the business card. Each stroke has a path
 * length of 1, so CSS can draw it in (the intro does).
 */
export const LETTERS = [
  // d: bowl and tall stem
  "M11 72a27 27 0 1 0 54 0a27 27 0 1 0-54 0M65 12V99",
  // e: bar, then the bowl round to the bottom right
  "M71 72H125A27 27 0 1 0 118.7 89.4",
  // a: bowl and stem
  "M133 72a27 27 0 1 0 54 0a27 27 0 1 0-54 0M187 45V99",
  // a: the same, closing the word
  "M195 72a27 27 0 1 0 54 0a27 27 0 1 0-54 0M249 45V99",
];

export function DeaaMark({ className = "", cut = false }: { className?: string; cut?: boolean }) {
  return (
    <svg className={`deaa-mark ${className}`} viewBox="0 4 262 108" aria-hidden="true" focusable="false">
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {LETTERS.map((d, i) => (
          <g key={d}>
            {cut && <path d={d} className="deaa-mark__cut" strokeWidth="19" />}
            <path
              d={d}
              className="deaa-mark__ink"
              strokeWidth="15"
              pathLength={1}
              style={{ "--i": i } as React.CSSProperties}
            />
          </g>
        ))}
      </g>
    </svg>
  );
}
