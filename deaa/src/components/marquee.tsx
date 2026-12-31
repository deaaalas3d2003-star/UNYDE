/** A slow, endless line of words. Decorative: the same words are listed in full on the page. */
export function Marquee({ items }: { items: string[] }) {
  const row = (
    <span className="marquee__row">
      {items.map((item, i) => (
        <span key={i} className="marquee__item">
          {item}
          <span className="marquee__star">✦</span>
        </span>
      ))}
    </span>
  );
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee__track">
        {row}
        {row}
      </div>
    </div>
  );
}
