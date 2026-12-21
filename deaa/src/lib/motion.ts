/**
 * One motion language, shared with globals.css (--ease, --ease-in-out,
 * --dur-fast, --dur-mid, --dur-slow): three speeds and two curves.
 */
export const EASE = [0.16, 1, 0.3, 1] as const;
export const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;
export const DUR = { fast: 0.3, mid: 0.55, slow: 1 } as const;
