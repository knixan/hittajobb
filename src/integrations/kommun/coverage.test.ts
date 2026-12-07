import { describe, expect, it } from "vitest";

import {
  COVERED_MUNICIPALITIES,
  COVERED_REGIONS,
} from "@/integrations/kommun/coverage";

describe("täckningen som visas på startsidan", () => {
  it("visar regioner från kommunskrapan bland regionerna", () => {
    expect(COVERED_REGIONS).toEqual(
      expect.arrayContaining(["Gävleborg", "Sörmland", "Kronoberg"]),
    );
  });

  it("räknar inte regionernas län som kommuner", () => {
    expect(COVERED_MUNICIPALITIES).not.toContain("Gävleborgs län");
    expect(COVERED_MUNICIPALITIES).toEqual(
      expect.arrayContaining(["Kalmar", "Luleå"]),
    );
  });

  it("listar inget två gånger", () => {
    expect(new Set(COVERED_REGIONS).size).toBe(COVERED_REGIONS.length);
    expect(new Set(COVERED_MUNICIPALITIES).size).toBe(
      COVERED_MUNICIPALITIES.length,
    );
  });
});
