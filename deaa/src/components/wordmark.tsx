/** The DEAA® typographic wordmark. Always Latin, always left-to-right. */
export function Wordmark({ className = "", as: Tag = "span" }: { className?: string; as?: "span" | "h1" | "p" }) {
  return (
    <Tag className={`wordmark ${className}`} translate="no">
      DEAA<span className="wordmark__reg" aria-hidden="true">®</span>
      <span className="sr-only">®</span>
    </Tag>
  );
}
