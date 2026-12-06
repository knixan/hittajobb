import { describe, expect, it } from "vitest";

import { mapWithConcurrency } from "@/integrations/shared/concurrency";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("mapWithConcurrency", () => {
  it("behåller ordningen på resultaten", async () => {
    const result = await mapWithConcurrency([30, 10, 20], 3, async (ms) => {
      await wait(ms);
      return ms * 2;
    });

    expect(result).toEqual([60, 20, 40]);
  });

  it("kör aldrig fler anrop samtidigt än gränsen", async () => {
    let running = 0;
    let maxRunning = 0;

    await mapWithConcurrency(Array.from({ length: 10 }), 4, async () => {
      running += 1;
      maxRunning = Math.max(maxRunning, running);
      await wait(5);
      running -= 1;
    });

    expect(maxRunning).toBe(4);
  });

  it("kör klart alla anrop innan det första felet kastas", async () => {
    const done: number[] = [];

    await expect(
      mapWithConcurrency([1, 2, 3], 2, async (value) => {
        if (value === 1) throw new Error("fel");
        await wait(5);
        done.push(value);
      }),
    ).rejects.toThrow("fel");
    expect(done.sort()).toEqual([2, 3]);
  });

  it("klarar en tom lista", async () => {
    await expect(mapWithConcurrency([], 4, async () => 1)).resolves.toEqual([]);
  });
});
