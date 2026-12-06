import { describe, expect, it } from "vitest";

import { shouldMigrate } from "./migrate-production.mjs";

describe("migrering vid bygge", () => {
  it("migrerar vid produktionsbygget", () => {
    expect(shouldMigrate({ VERCEL_ENV: "production" })).toBe(true);
  });

  it.each(["preview", "development", undefined])(
    "migrerar inte när VERCEL_ENV är %s",
    (VERCEL_ENV) => {
      expect(shouldMigrate({ VERCEL_ENV })).toBe(false);
    },
  );
});
