import { describe, expect, it } from "vitest";

import {
  evaluateHit,
  extractHighestExperienceRequirement,
  findExcludedTerm,
} from "@/integrations/shared/evaluation";

const profile = {
  roles: ["Fullstackutvecklare"],
  keywords: ["React"],
  workplaceTypes: ["REMOTE", "HYBRID", "ONSITE"],
  excludedTerms: ["lead", "senior", "chef"],
  maxExperienceYears: 4,
};

describe("findExcludedTerm", () => {
  it("hittar ordet som del av ett ord i titeln", () => {
    const terms = ["senior", "chef", "lead"];
    expect(
      findExcludedTerm(terms, "Seniora fullstackutvecklare med frontendfokus"),
    ).toBe("senior");
    expect(findExcludedTerm(terms, "Enhetschef IT")).toBe("chef");
    expect(findExcludedTerm(terms, "UX Lead")).toBe("lead");
  });

  it("struntar i skiftläge och mellanslag runt ordet", () => {
    expect(findExcludedTerm([" Chef "], "IT-CHEF till kommunen")).toBe(
      " Chef ",
    );
  });

  it("kräver att korta ord står för sig själva", () => {
    expect(findExcludedTerm(["VD"], "VD-assistent")).toBe("VD");
    expect(findExcludedTerm(["VD"], "Avdelningssekreterare")).toBeUndefined();
    expect(findExcludedTerm(["qa"], "Utvecklare i Qatar")).toBeUndefined();
  });

  it("hoppar över tomma ord", () => {
    expect(findExcludedTerm(["", "  "], "Systemutvecklare")).toBeUndefined();
  });
});

describe("evaluateHit och uteslutningsord", () => {
  it("utesluter inte för ord som bara står i annonstexten", () => {
    const evaluation = evaluateHit(profile, {
      title: "Systemutvecklare",
      description:
        "Du får stöd av seniora kollegor. Din chef blir Per Järmark, konsultchef på AFRY. Support from senior leadership.",
    });

    expect(evaluation.excluded).toBe(false);
  });

  it("utesluter när titeln innehåller ordet och visar ordet i skälet", () => {
    const evaluation = evaluateHit(profile, {
      title: "Senior fullstackutvecklare",
      description: "Bygg webbappar i React.",
    });

    expect(evaluation.excluded).toBe(true);
    expect(evaluation.reasons).toEqual([
      'Exkluderad: titeln innehåller "senior".',
    ]);
    expect(evaluation.keywordScore).toBe(0);
  });

  it("tar inte med bemanningsföretagets egen erfarenhet", () => {
    const evaluation = evaluateHit(profile, {
      title: "Junior DevOps Engineer",
      description:
        "Cirka 1 till 3 års relevant arbetslivserfarenhet inom DevOps. Vi är verksamma inom HR och IT och har över 20 års erfarenhet i branschen.",
    });

    expect(evaluation.excluded).toBe(false);
  });
});

describe("extractHighestExperienceRequirement", () => {
  it("räknar ett spann med den lägre siffran", () => {
    expect(
      extractHighestExperienceRequirement(
        "Du har 3–8 års relevant erfarenhet, vilket motsvarar kompetensnivå 3.",
      ),
    ).toBe(3);
    expect(
      extractHighestExperienceRequirement("Har 3-7 års erfarenhet inom C++."),
    ).toBe(3);
    expect(
      extractHighestExperienceRequirement(
        "Cirka 1 till 3 års relevant arbetslivserfarenhet.",
      ),
    ).toBe(1);
    expect(
      extractHighestExperienceRequirement("2 to 4 years of experience."),
    ).toBe(2);
  });

  it("hoppar över erfarenhet i eller inom branschen", () => {
    expect(
      extractHighestExperienceRequirement(
        "Med över 20 års erfarenhet i branschen arbetar vi med HR.",
      ),
    ).toBeNull();
    expect(
      extractHighestExperienceRequirement(
        "We have 25 years of experience in the industry.",
      ),
    ).toBeNull();
    expect(
      extractHighestExperienceRequirement(
        "Med 20 års erfarenhet inom branschen. Du har minst 3 års erfarenhet av React.",
      ),
    ).toBe(3);
  });

  it("läser plustecken och engelska krav", () => {
    expect(
      extractHighestExperienceRequirement(
        "5+ years of experience in software development.",
      ),
    ).toBe(5);
    expect(
      extractHighestExperienceRequirement("Har minst 10 års erfarenhet."),
    ).toBe(10);
  });

  it("läser inte en del av ett längre tal", () => {
    expect(
      extractHighestExperienceRequirement("Företaget har 120 års erfarenhet."),
    ).toBeNull();
  });
});
