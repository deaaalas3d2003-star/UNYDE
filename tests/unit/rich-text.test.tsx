import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { RichText } from "@/components/ai/rich-text";

const render = (text: string) =>
  renderToStaticMarkup(<RichText text={text} renderCitation={(n, key) => <sup key={key}>[{n}]</sup>} />);

describe("AI answer renderer", () => {
  it("never renders HTML from model output", () => {
    const html = render('<img src=x onerror="alert(1)"> <script>alert(1)</script>');
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<script");
    expect(html).toContain("&lt;script&gt;");
  });

  it("renders basic markdown and citation chips", () => {
    const html = render("## Title\n\n- **bold** item [1]\n- `code`");
    expect(html).toContain("<strong>bold</strong>");
    expect(html).toContain("<sup>[1]</sup>");
    expect(html).toContain("<code");
    expect(html).toContain(">Title</p>");
  });

  it("does not turn markdown links into anchors", () => {
    expect(render("[click](javascript:alert(1))")).not.toContain("<a");
  });
});
