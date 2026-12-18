import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

/** Language tests: Arabic and English must stay complete and consistent. */
const dir = path.resolve(__dirname, "../../locales");
const namespaces = fs.readdirSync(path.join(dir, "en")).filter((f) => f.endsWith(".json"));

function flatten(obj: unknown, prefix = ""): Record<string, unknown> {
  if (obj && typeof obj === "object" && !Array.isArray(obj)) {
    return Object.entries(obj).reduce<Record<string, unknown>>(
      (acc, [k, v]) => Object.assign(acc, flatten(v, prefix ? `${prefix}.${k}` : k)),
      {},
    );
  }
  return { [prefix]: obj };
}
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)[,}]/g)].map((m) => m[1]).sort();

describe("translations", () => {
  it("has the same namespaces in both languages", () => {
    expect(fs.readdirSync(path.join(dir, "ar")).filter((f) => f.endsWith(".json")).sort()).toEqual([...namespaces].sort());
  });

  for (const ns of namespaces) {
    it(`${ns}: same keys, non-empty values, same placeholders`, () => {
      const en = flatten(JSON.parse(fs.readFileSync(path.join(dir, "en", ns), "utf8")));
      const ar = flatten(JSON.parse(fs.readFileSync(path.join(dir, "ar", ns), "utf8")));
      expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort());
      for (const [k, v] of Object.entries(en)) {
        const a = ar[k];
        if (typeof v === "string") {
          expect(v.trim(), `en ${ns}:${k}`).not.toBe("");
          expect(typeof a === "string" && a.trim(), `ar ${ns}:${k}`).toBeTruthy();
          expect(placeholders(a as string), `${ns}:${k}`).toEqual(placeholders(v));
        } else if (Array.isArray(v)) {
          expect(Array.isArray(a) && a.length, `${ns}:${k}`).toBe(v.length);
        }
      }
    });
  }

  it("never translates or renames the product name", () => {
    for (const ns of namespaces) {
      const ar = fs.readFileSync(path.join(dir, "ar", ns), "utf8");
      expect(ar, ns).not.toMatch(/يونايد|يوناي|يونيد/);
    }
  });
});
