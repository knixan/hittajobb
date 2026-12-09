import { describe, expect, it } from "vitest";

import { searchProfileSchema } from "@/lib/validation/search-profile";

const giltigProfil = {
  id: "cjld2cjxh0000qzrmn831i7rn",
  name: "Frontend i Stockholm",
  roles: "Frontendutvecklare",
  keywords: "React",
  locations: "Stockholm",
  workplaceTypes: ["HYBRID"],
  excludedTerms: "",
  sourceSlugs: ["platsbanken"],
  active: true,
};

describe("searchProfileSchema, högsta erfarenhetskrav", () => {
  it("gör ett tömt fält till null, så att ett sparat krav kan tas bort", () => {
    const parsed = searchProfileSchema.parse({
      ...giltigProfil,
      maxExperienceYears: "",
    });

    expect(parsed.maxExperienceYears).toBeNull();
  });

  it("gör ett saknat fält till null, inte 0", () => {
    expect(
      searchProfileSchema.parse({ ...giltigProfil, maxExperienceYears: null })
        .maxExperienceYears,
    ).toBeNull();
    expect(
      searchProfileSchema.parse(giltigProfil).maxExperienceYears,
    ).toBeNull();
  });

  it("tar emot antal år som text från formuläret", () => {
    expect(
      searchProfileSchema.parse({ ...giltigProfil, maxExperienceYears: "3" })
        .maxExperienceYears,
    ).toBe(3);
    expect(
      searchProfileSchema.parse({ ...giltigProfil, maxExperienceYears: "0" })
        .maxExperienceYears,
    ).toBe(0);
  });

  it("nekar fler än 50 år och decimaler", () => {
    expect(
      searchProfileSchema.safeParse({
        ...giltigProfil,
        maxExperienceYears: "51",
      }).success,
    ).toBe(false);
    expect(
      searchProfileSchema.safeParse({
        ...giltigProfil,
        maxExperienceYears: "2.5",
      }).success,
    ).toBe(false);
  });
});
