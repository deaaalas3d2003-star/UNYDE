import * as React from "react";

/**
 * Minimal, safe Markdown renderer for AI answers. It never injects HTML:
 * everything is built as React elements (text is escaped by React).
 * Supports paragraphs, headings (#..###), bullet / numbered lists, **bold**,
 * *italic*, `code`, and citation markers [n] rendered via `renderCitation`.
 */
type Inline = (n: number, key: string) => React.ReactNode;

const BULLET = /^\s*[-*•]\s+/;
const NUMBERED = /^\s*\d+[.)]\s+/;
const HEADING = /^(#{1,3})\s+(.*)$/;

function inline(text: string, cite: Inline, keyBase: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`|\[\d{1,2}\])/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    const key = `${keyBase}-${k++}`;
    if (tok.startsWith("**")) out.push(<strong key={key}>{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith("`"))
      out.push(
        <code key={key} className="rounded bg-surface-2 px-1 py-0.5 text-[0.9em]" dir="ltr">
          {tok.slice(1, -1)}
        </code>,
      );
    else if (tok.startsWith("[")) out.push(cite(Number(tok.slice(1, -1)), key));
    else out.push(<em key={key}>{tok.slice(1, -1)}</em>);
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function RichText({ text, renderCitation }: { text: string; renderCitation: Inline }) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let b = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      blocks.push(
        <p key={b} className="font-semibold">
          {inline(heading[2], renderCitation, `h${b}`)}
        </p>,
      );
      b++;
      i++;
      continue;
    }
    if (BULLET.test(line) || NUMBERED.test(line)) {
      const ordered = NUMBERED.test(line);
      const re = ordered ? NUMBERED : BULLET;
      const items: string[] = [];
      while (i < lines.length && re.test(lines[i])) {
        items.push(lines[i].replace(re, ""));
        i++;
      }
      const ListTag = ordered ? "ol" : "ul";
      blocks.push(
        <ListTag key={b} className={ordered ? "list-decimal space-y-1 ps-5" : "list-disc space-y-1 ps-5"}>
          {items.map((it, j) => (
            <li key={j}>{inline(it, renderCitation, `l${b}-${j}`)}</li>
          ))}
        </ListTag>,
      );
      b++;
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !HEADING.test(lines[i]) && !BULLET.test(lines[i]) && !NUMBERED.test(lines[i])) {
      para.push(lines[i]);
      i++;
    }
    blocks.push(<p key={b}>{inline(para.join(" "), renderCitation, `p${b}`)}</p>);
    b++;
  }
  return <div className="space-y-3 leading-7">{blocks}</div>;
}
