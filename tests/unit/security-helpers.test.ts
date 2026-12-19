import { describe, expect, it, vi } from "vitest";
import { actorHash, signFileUrl, verifyFileSignature } from "@/lib/storage";
import { estimateCostMicros } from "@/lib/ai/provider";

function parse(url: string) {
  const u = new URL(url, "http://x");
  return { exp: u.searchParams.get("exp"), sig: u.searchParams.get("sig") };
}

describe("signed file URLs", () => {
  it("verify for the same kind, file and user", () => {
    const { exp, sig } = parse(signFileUrl("material", "m1", "u1"));
    expect(verifyFileSignature("material", "m1", "u1", exp, sig)).toBe(true);
  });

  it("are bound to the user, the file and the kind", () => {
    const { exp, sig } = parse(signFileUrl("material", "m1", "u1"));
    expect(verifyFileSignature("material", "m1", "u2", exp, sig)).toBe(false);
    expect(verifyFileSignature("material", "m2", "u1", exp, sig)).toBe(false);
    expect(verifyFileSignature("transcript", "m1", "u1", exp, sig)).toBe(false);
  });

  it("reject tampered expiry, missing parameters and expired links", () => {
    const { exp, sig } = parse(signFileUrl("material", "m1", "u1"));
    expect(verifyFileSignature("material", "m1", "u1", String(Number(exp) + 1000), sig)).toBe(false);
    expect(verifyFileSignature("material", "m1", "u1", null, sig)).toBe(false);
    expect(verifyFileSignature("material", "m1", "u1", exp, null)).toBe(false);
    expect(verifyFileSignature("material", "m1", "u1", exp, `${sig}x`)).toBe(false);

    vi.useFakeTimers();
    const signed = parse(signFileUrl("material", "m1", "u1", 60));
    vi.advanceTimersByTime(61_000);
    expect(verifyFileSignature("material", "m1", "u1", signed.exp, signed.sig)).toBe(false);
    vi.useRealTimers();
  });
});

describe("pseudonymous analytics", () => {
  it("is stable per user, distinct between users and does not contain the id", () => {
    expect(actorHash("user-1")).toBe(actorHash("user-1"));
    expect(actorHash("user-1")).not.toBe(actorHash("user-2"));
    expect(actorHash("user-1")).not.toContain("user-1");
    expect(actorHash("user-1")).toMatch(/^[0-9a-f]{32}$/);
  });
});

describe("AI cost estimate", () => {
  it("uses per-million-token prices", () => {
    // 1M input on the default model = $4 = 4,000,000 micro-dollars
    expect(estimateCostMicros("claude-opus-5-5", { inputTokens: 1_000_000, outputTokens: 0, cacheReadTokens: 0 })).toBe(4_000_000);
    expect(estimateCostMicros("unknown-model", { inputTokens: 0, outputTokens: 1000, cacheReadTokens: 0 })).toBe(20_000);
  });
});

describe("test-only rate-limit switch", () => {
  it("is ignored unless the database is a test database", async () => {
    const { rateLimitDisabledForTests } = await import("@/lib/rate-limit");
    const saved = { flag: process.env.UNYDE_DISABLE_AUTH_RATE_LIMIT, db: process.env.DATABASE_URL };
    process.env.UNYDE_DISABLE_AUTH_RATE_LIMIT = "1";
    process.env.DATABASE_URL = "postgres://u:p@db.example.com:5432/unyde";
    expect(rateLimitDisabledForTests()).toBe(false);
    process.env.DATABASE_URL = "postgres://u:p@localhost:5432/unyde_test";
    expect(rateLimitDisabledForTests()).toBe(true);
    process.env.UNYDE_DISABLE_AUTH_RATE_LIMIT = "";
    expect(rateLimitDisabledForTests()).toBe(false);
    process.env.UNYDE_DISABLE_AUTH_RATE_LIMIT = saved.flag;
    process.env.DATABASE_URL = saved.db;
  });
});

describe("client IP behind trusted proxies", () => {
  it("ignores client-supplied X-Forwarded-For entries", async () => {
    const { clientIpFrom } = await import("@/lib/rate-limit");
    // client forged "1.1.1.1"; our proxy appended the real address
    expect(clientIpFrom("1.1.1.1, 203.0.113.9", null, 1)).toBe("203.0.113.9");
    expect(clientIpFrom("1.1.1.1, 203.0.113.9, 10.0.0.2", null, 2)).toBe("203.0.113.9");
    expect(clientIpFrom(null, "198.51.100.4", 1)).toBe("198.51.100.4");
    expect(clientIpFrom("1.1.1.1", null, 0)).toBe("unknown");
  });
});
