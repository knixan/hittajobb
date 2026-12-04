import { describe, expect, it } from "vitest";
import { z } from "zod";

// Speglar toggleStarSchema från actions.ts – testar parsningen isolerat
// eftersom server actions kräver full servermiljö.

describe("toggleStarSchema – starred-fältet", () => {
  // Exakt schemat som används i actions.ts idag:
  const currentSchema = z.object({
    jobId: z.string().cuid(),
    searchProfileId: z.string().cuid(),
    starred: z.coerce.boolean(),
  });

  // Det korrekta schemat:
  const fixedSchema = z.object({
    jobId: z.string().cuid(),
    searchProfileId: z.string().cuid(),
    starred: z.enum(["true", "false"]).transform((v) => v === "true"),
  });

  const validInput = {
    jobId: "cm1234567890abcdefghijklmn",
    searchProfileId: "cm1234567890abcdefghijklmo",
  };

  it("BUG: z.coerce.boolean() konverterar strängen 'false' till true", () => {
    // Visar att det nuvarande schemat har en bugg:
    // Boolean("false") === true i JavaScript
    const result = currentSchema.parse({ ...validInput, starred: "false" });
    // Det här BORDE vara false, men buggen gör att det blir true:
    expect(result.starred).toBe(true);
  });

  it("fixat schema: 'false' ger false", () => {
    const result = fixedSchema.parse({ ...validInput, starred: "false" });
    expect(result.starred).toBe(false);
  });

  it("fixat schema: 'true' ger true", () => {
    const result = fixedSchema.parse({ ...validInput, starred: "true" });
    expect(result.starred).toBe(true);
  });

  it("fixat schema: avvisar oväntade värden", () => {
    const result = fixedSchema.safeParse({
      ...validInput,
      starred: "maybe",
    });
    expect(result.success).toBe(false);
  });
});
