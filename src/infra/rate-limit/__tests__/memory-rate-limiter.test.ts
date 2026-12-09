import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createRateLimiter,
  getRateLimitClientKey,
} from "../memory-rate-limiter";

describe("createRateLimiter", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows requests within limit and blocks once exceeded", () => {
    const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 2 });

    const first = limiter.check("user:1");
    expect(first.allowed).toBe(true);
    expect(first.remaining).toBe(1);

    const second = limiter.check("user:1");
    expect(second.allowed).toBe(true);
    expect(second.remaining).toBe(0);

    const blocked = limiter.check("user:1");
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.resetAfterSeconds).toBeGreaterThanOrEqual(1);
  });

  it("isolates buckets across different keys", () => {
    const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 1 });

    expect(limiter.check("user:1").allowed).toBe(true);
    expect(limiter.check("user:1").allowed).toBe(false);
    expect(limiter.check("user:2").allowed).toBe(true);
  });

  it("resets allowance after window expires", () => {
    const limiter = createRateLimiter({ windowMs: 10_000, maxRequests: 1 });

    expect(limiter.check("user:1").allowed).toBe(true);
    expect(limiter.check("user:1").allowed).toBe(false);

    vi.advanceTimersByTime(10_001);

    const afterWindow = limiter.check("user:1");
    expect(afterWindow.allowed).toBe(true);
    expect(afterWindow.remaining).toBe(0);
  });
});

describe("getRateLimitClientKey", () => {
  it("prefers authenticated userId over IP headers", () => {
    const req = new Request("http://localhost/api/simulations", {
      headers: { "x-forwarded-for": "1.2.3.4" },
    });
    expect(getRateLimitClientKey(req, "user-abc")).toBe("user:user-abc");
  });

  it("falls back to x-forwarded-for, x-real-ip, and anonymous", () => {
    const forwarded = new Request("http://localhost", {
      headers: { "x-forwarded-for": "203.0.113.1, 10.0.0.1" },
    });
    expect(getRateLimitClientKey(forwarded)).toBe("ip:203.0.113.1");

    const realIp = new Request("http://localhost", {
      headers: { "x-real-ip": "198.51.100.2" },
    });
    expect(getRateLimitClientKey(realIp)).toBe("ip:198.51.100.2");

    const anon = new Request("http://localhost");
    expect(getRateLimitClientKey(anon)).toBe("ip:anonymous");
  });
});
