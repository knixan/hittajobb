import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  count: vi.fn(),
  deleteMany: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    aiRequest: {
      create: mocks.create,
      count: mocks.count,
      deleteMany: mocks.deleteMany,
    },
  },
}));

import {
  AiRateLimitError,
  RATE_LIMIT_REQUESTS,
  registerRateLimitedRequest,
} from "./rate-limit";

describe("rate limit för AI-anrop", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.create.mockResolvedValue({ id: "anrop-1" });
    mocks.deleteMany.mockResolvedValue({ count: 1 });
  });

  it("sparar anropet först och räknar sedan, så att samtidiga anrop syns", async () => {
    mocks.count.mockResolvedValue(1);

    await registerRateLimitedRequest("user-1");

    // Vilket jobb anropet gällde sparas inte.
    expect(mocks.create).toHaveBeenCalledWith({
      data: { userId: "user-1" },
      select: { id: true },
    });
    expect(mocks.create.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.count.mock.invocationCallOrder[0],
    );
    expect(mocks.deleteMany).not.toHaveBeenCalled();
  });

  it("släpper igenom det femte anropet inom en minut", async () => {
    mocks.count.mockResolvedValue(RATE_LIMIT_REQUESTS);

    await expect(registerRateLimitedRequest("user-1")).resolves.toBeUndefined();
  });

  it("nekar det sjätte anropet och tar bort raden igen", async () => {
    mocks.count.mockResolvedValue(RATE_LIMIT_REQUESTS + 1);

    await expect(registerRateLimitedRequest("user-1")).rejects.toBeInstanceOf(
      AiRateLimitError,
    );
    expect(mocks.deleteMany).toHaveBeenCalledWith({
      where: { id: "anrop-1" },
    });
  });

  it("räknar bara användarens egna anrop den senaste minuten", async () => {
    mocks.count.mockResolvedValue(0);
    const before = Date.now();

    await registerRateLimitedRequest("user-1");

    const where = mocks.count.mock.calls[0][0].where;
    expect(where.userId).toBe("user-1");
    const windowStart = (where.createdAt.gte as Date).getTime();
    expect(before - windowStart).toBeGreaterThanOrEqual(59_000);
    expect(before - windowStart).toBeLessThanOrEqual(61_000);
  });
});
