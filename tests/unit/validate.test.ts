import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { FileRejected, validateMaterialFile, validateTranscriptFile } from "@/lib/files/validate";

const MB = 1024 * 1024;
const pdf = Buffer.from("%PDF-1.7\n%test\n");

async function ooxml(kind: "pptx" | "docx", opts: { macro?: boolean } = {}) {
  const zip = new JSZip();
  const ct = opts.macro
    ? '<Types><Override ContentType="application/vnd.ms-powerpoint.presentation.macroEnabled.main+xml"/></Types>'
    : "<Types></Types>";
  zip.file("[Content_Types].xml", ct);
  zip.file(kind === "pptx" ? "ppt/presentation.xml" : "word/document.xml", "<x/>");
  if (opts.macro) zip.file("ppt/vbaProject.bin", "x");
  return zip.generateAsync({ type: "nodebuffer" });
}

async function reason(p: Promise<unknown>) {
  try {
    await p;
    return "accepted";
  } catch (e) {
    return e instanceof FileRejected ? e.reason : `unexpected: ${String(e)}`;
  }
}

describe("material upload validation (uploads are untrusted)", () => {
  it("accepts real PDF, PPTX, DOCX and UTF-8 TXT files", async () => {
    expect((await validateMaterialFile("a.pdf", pdf, MB)).type).toBe("pdf");
    expect((await validateMaterialFile("a.pptx", await ooxml("pptx"), MB)).type).toBe("pptx");
    expect((await validateMaterialFile("a.docx", await ooxml("docx"), MB)).type).toBe("docx");
    const txt = await validateMaterialFile("notes.TXT", Buffer.from("مرحبا — hello"), MB);
    expect(txt.type).toBe("txt");
    expect(txt.sha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it("rejects disallowed extensions", async () => {
    for (const name of ["a.exe", "a.html", "a.svg", "a.js", "a.pdf.exe", "noext"]) {
      expect(await reason(validateMaterialFile(name, pdf, MB))).toBe("bad_type");
    }
  });

  it("rejects files whose content does not match the extension", async () => {
    expect(await reason(validateMaterialFile("fake.pdf", Buffer.from("<html><script>"), MB))).toBe("mismatch");
    expect(await reason(validateMaterialFile("fake.pptx", pdf, MB))).toBe("mismatch");
    expect(await reason(validateMaterialFile("doc.pptx", await ooxml("docx"), MB))).toBe("mismatch");
    expect(await reason(validateMaterialFile("bin.txt", Buffer.from([0x41, 0x00, 0x42]), MB))).toBe("mismatch");
    expect(await reason(validateMaterialFile("bad.txt", Buffer.from([0xc3, 0x28]), MB))).toBe("mismatch");
  });

  it("rejects macro-enabled Office files", async () => {
    expect(await reason(validateMaterialFile("m.pptx", await ooxml("pptx", { macro: true }), MB))).toBe("macro");
  });

  it("rejects corrupt archives, empty and oversized files", async () => {
    const broken = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.alloc(50)]);
    expect(await reason(validateMaterialFile("x.docx", broken, MB))).toBe("corrupt");
    expect(await reason(validateMaterialFile("x.pdf", Buffer.alloc(0), MB))).toBe("empty");
    expect(await reason(validateMaterialFile("x.pdf", Buffer.concat([pdf, Buffer.alloc(MB)]), MB))).toBe("too_large");
  });
});

describe("transcript validation", () => {
  it("accepts PDF, PNG and JPG by signature", () => {
    expect(validateTranscriptFile("t.pdf", pdf, MB).type).toBe("pdf");
    expect(validateTranscriptFile("t.png", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]), MB).type).toBe("png");
    expect(validateTranscriptFile("t.jpeg", Buffer.from([0xff, 0xd8, 0xff, 0xe0]), MB).type).toBe("jpg");
  });
  it("rejects mismatches and other types", () => {
    expect(() => validateTranscriptFile("t.png", pdf, MB)).toThrow(FileRejected);
    expect(() => validateTranscriptFile("t.gif", pdf, MB)).toThrow(FileRejected);
  });
});
