import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ queryRaw: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({ prisma: { $queryRaw: mocks.queryRaw } }));

import {
  consumeUserRateLimit,
  MAX_USER_RATE_LIMIT_WINDOW_SECONDS,
  rateLimitDecision,
} from "@/data/user-rate-limit";
import { USER_SYNC_LIMIT } from "@/data/sync-throttle";
import { authRateLimitRules } from "@/lib/auth-rate-limit";

const NOW = Date.UTC(2026, 11, 8, 12, 0, 0);
const regel = { window: 600, max: 5 };

beforeEach(() => {
  mocks.queryRaw.mockReset();
});

describe("rateLimitDecision", () => {
  it("släpper igenom upp till och med gränsen", () => {
    expect(
      rateLimitDecision({ count: 1, windowStartedAt: NOW }, regel, NOW),
    ).toEqual({ status: "ok" });
    expect(
      rateLimitDecision({ count: 5, windowStartedAt: NOW }, regel, NOW),
    ).toEqual({ status: "ok" });
  });

  it("spärrar över gränsen och säger hur många minuter som är kvar", () => {
    expect(
      rateLimitDecision(
        { count: 6, windowStartedAt: NOW - 3 * 60_000 },
        regel,
        NOW,
      ),
    ).toEqual({ status: "limited", retryInMinutes: 7 });
  });

  it("säger minst en minut, även när fönstret nästan är slut", () => {
    expect(
      rateLimitDecision(
        { count: 6, windowStartedAt: NOW - 599_000 },
        regel,
        NOW,
      ),
    ).toEqual({ status: "limited", retryInMinutes: 1 });
  });
});

describe("consumeUserRateLimit", () => {
  it("räknar med användarens nyckel och returnerar beslutet", async () => {
    mocks.queryRaw.mockResolvedValue([
      { count: 6, lastRequest: BigInt(NOW - 60_000) },
    ]);

    const result = await consumeUserRateLimit(
      "change-password",
      "anvandare-1",
      regel,
      NOW,
    );

    expect(result).toEqual({ status: "limited", retryInMinutes: 9 });
    const values = mocks.queryRaw.mock.calls[0]!.slice(1);
    expect(values).toContain("anvandare:change-password:anvandare-1");
  });

  it("nekar fönster längre än en timme, som better-auth skulle rensa bort", async () => {
    await expect(
      consumeUserRateLimit("test", "anvandare-1", { window: 7200, max: 1 }),
    ).rejects.toThrow();
    expect(mocks.queryRaw).not.toHaveBeenCalled();
  });
});

describe("fönstren som används", () => {
  it("är högst en timme, så att better-auths rensning inte nollställer dem", () => {
    const fonster = [
      authRateLimitRules["/change-password"].window,
      authRateLimitRules["/delete-user"].window,
      USER_SYNC_LIMIT.window,
    ];
    for (const window of fonster) {
      expect(window).toBeLessThanOrEqual(MAX_USER_RATE_LIMIT_WINDOW_SECONDS);
    }
  });

  it("ryms i better-auths längsta fönster, som avgör när rader rensas", () => {
    const langsta = Math.max(
      ...Object.values(authRateLimitRules).map((rule) => rule.window),
    );
    expect(MAX_USER_RATE_LIMIT_WINDOW_SECONDS).toBeLessThanOrEqual(langsta);
  });
});
