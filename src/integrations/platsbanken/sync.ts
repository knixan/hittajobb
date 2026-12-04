import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import {
  searchPlatsbanken,
  type PlatsbankenHit,
} from "@/integrations/platsbanken/client";
import { extractHighestExperienceRequirement } from "@/integrations/shared/evaluation";
import { prisma } from "@/lib/prisma";

const PLATSBANKEN_SOURCE = {
  slug: "platsbanken",
  name: "Platsbanken",
  baseUrl: "https://arbetsformedlingen.se/platsbanken/annonser",
  kind: "API" as const,
};

export type PlatsbankenSyncResult = {
  fetched: number;
  saved: number;
};

export async function syncPlatsbankenForProfile(
  userId: string,
  profileId: string,
): Promise<PlatsbankenSyncResult> {
  const profile = await prisma.searchProfile.findFirst({
    where: { id: profileId, userId },
    select: {
      id: true,
      roles: true,
      keywords: true,
      locations: true,
      workplaceTypes: true,
      excludedTerms: true,
      maxExperienceYears: true,
      sources: { select: { jobSource: { select: { slug: true } } } },
    },
  });

  if (!profile) {
    throw new Error("Sökprofilen kunde inte hittas.");
  }
  if (
    !profile.sources.some(({ jobSource }) => jobSource.slug === "platsbanken")
  ) {
    throw new Error("Platsbanken är inte vald för den här sökprofilen.");
  }

  const source = await prisma.jobSource.upsert({
    where: { slug: PLATSBANKEN_SOURCE.slug },
    create: PLATSBANKEN_SOURCE,
    update: {
      name: PLATSBANKEN_SOURCE.name,
      baseUrl: PLATSBANKEN_SOURCE.baseUrl,
      enabled: true,
    },
  });

  await prisma.searchProfileSource.upsert({
    where: {
      searchProfileId_jobSourceId: {
        searchProfileId: profile.id,
        jobSourceId: source.id,
      },
    },
    create: { searchProfileId: profile.id, jobSourceId: source.id },
    update: {},
  });

  const hitsById = new Map<string, PlatsbankenHit>();
  const locations =
    profile.locations.length > 0 ? profile.locations : [undefined];

  const terms = getSearchTerms([...profile.roles, ...profile.keywords]);

  // JobTech kräver att en annons matchar alla ord i frågan. Sök därför på ett
  // ord i taget och slå ihop träffarna, annars ger flera ord oftast noll jobb.
  for (const location of locations) {
    for (const term of terms) {
      const result = await searchPlatsbanken({
        keywords: term ? [term] : [],
        location,
      });

      for (const hit of result.hits) {
        hitsById.set(hit.id, hit);
      }
    }
  }

  for (const hit of hitsById.values()) {
    const data = mapPlatsbankenHit(hit, source.id);
    const evaluation = evaluateProfileMatch(profile, hit);
    const job = await prisma.job.upsert({
      where: {
        sourceId_externalId: {
          sourceId: source.id,
          externalId: hit.id,
        },
      },
      create: data,
      update: {
        ...data,
        firstSeenAt: undefined,
        lastSeenAt: new Date(),
      },
      select: { id: true },
    });

    if (!evaluation.excluded) {
      await prisma.jobMatch.updateMany({
        where: {
          searchProfileId: profile.id,
          jobId: job.id,
          progress: "DISMISSED",
          hiddenAt: null,
        },
        data: { progress: "UNREAD" },
      });
    }

    await prisma.jobMatch.upsert({
      where: {
        searchProfileId_jobId: {
          searchProfileId: profile.id,
          jobId: job.id,
        },
      },
      create: {
        searchProfileId: profile.id,
        jobId: job.id,
        reasons: evaluation.reasons,
        progress: evaluation.excluded ? "DISMISSED" : "UNREAD",
        relevanceScore: evaluation.excluded ? 0 : null,
      },
      update: {
        reasons: evaluation.reasons,
        ...(evaluation.excluded
          ? { progress: "DISMISSED" as const, relevanceScore: 0 }
          : {}),
      },
    });
  }

  return { fetched: hitsById.size, saved: hitsById.size };
}

type ProfileCriteria = {
  roles: string[];
  keywords: string[];
  workplaceTypes: string[];
  excludedTerms: string[];
  maxExperienceYears: number | null;
};

const MAX_SEARCH_TERMS = 10;

/** Unika sökord (skiftlägesokänsligt), högst MAX_SEARCH_TERMS stycken. */
export function getSearchTerms(values: string[]): Array<string | undefined> {
  const unique = new Map<string, string>();
  for (const value of values) {
    const term = value.trim();
    const key = term.toLocaleLowerCase("sv-SE");
    if (term && !unique.has(key)) unique.set(key, term);
  }
  const terms = [...unique.values()].slice(0, MAX_SEARCH_TERMS);
  return terms.length > 0 ? terms : [undefined];
}

export function evaluateProfileMatch(
  profile: ProfileCriteria,
  hit: PlatsbankenHit,
) {
  const searchableText = `${hit.headline}\n${hit.description?.text ?? ""}`;
  const normalizedText = searchableText.toLocaleLowerCase("sv-SE");
  const reasons: string[] = [];
  const exclusions: string[] = [];

  const excludedTerm = profile.excludedTerms.find((term) =>
    normalizedText.includes(term.toLocaleLowerCase("sv-SE")),
  );
  if (excludedTerm) {
    exclusions.push(
      `annonsen innehåller det exkluderade värdet ”${excludedTerm}”`,
    );
  }

  const requiredExperience =
    extractHighestExperienceRequirement(searchableText);
  if (
    profile.maxExperienceYears !== null &&
    requiredExperience !== null &&
    requiredExperience > profile.maxExperienceYears
  ) {
    exclusions.push(
      `annonsen kräver ${requiredExperience} års erfarenhet, över profilens gräns ${profile.maxExperienceYears}`,
    );
  }

  const workplaceType = mapWorkplaceType(hit.workplace_model?.label);
  if (
    workplaceType !== "UNKNOWN" &&
    !profile.workplaceTypes.includes(workplaceType)
  ) {
    exclusions.push(`arbetsformen ${workplaceType.toLowerCase()} är inte vald`);
  }

  const matchedRoles = profile.roles.filter((role) =>
    normalizedText.includes(role.toLocaleLowerCase("sv-SE")),
  );
  const matchedKeywords = profile.keywords.filter((keyword) =>
    normalizedText.includes(keyword.toLocaleLowerCase("sv-SE")),
  );
  if (matchedRoles.length > 0)
    reasons.push(`Matchande roller: ${matchedRoles.join(", ")}.`);
  if (matchedKeywords.length > 0)
    reasons.push(`Matchande nyckelord: ${matchedKeywords.join(", ")}.`);
  if (reasons.length === 0)
    reasons.push("Hämtad från profilens sökfråga och plats.");

  if (exclusions.length > 0) {
    return {
      excluded: true,
      reasons: exclusions.map((reason) => `Exkluderad: ${reason}.`),
    };
  }

  return { excluded: false, reasons };
}

export function mapPlatsbankenHit(
  hit: PlatsbankenHit,
  sourceId: string,
): Prisma.JobUncheckedCreateInput {
  return {
    sourceId,
    externalId: hit.id,
    title: hit.headline,
    company:
      hit.employer?.name ?? hit.employer?.workplace ?? "Okänd arbetsgivare",
    location:
      hit.workplace_address?.city ??
      hit.workplace_address?.municipality ??
      hit.workplace_address?.region ??
      null,
    description: hit.description?.text ?? null,
    url: hit.webpage_url,
    employmentType: hit.employment_type?.label ?? null,
    workplaceType: mapWorkplaceType(hit.workplace_model?.label),
    techStack: [],
    publishedAt: parseDate(hit.publication_date),
    expiresAt: parseDate(hit.application_deadline),
    raw: hit as unknown as Prisma.InputJsonValue,
  };
}

function parseDate(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function mapWorkplaceType(label: string | null | undefined) {
  const normalized = label?.toLocaleLowerCase("sv-SE") ?? "";
  if (normalized.includes("hybrid")) return "HYBRID" as const;
  if (normalized.includes("distans") || normalized.includes("remote")) {
    return "REMOTE" as const;
  }
  if (normalized.includes("arbetsplats") || normalized.includes("på plats")) {
    return "ONSITE" as const;
  }
  return "UNKNOWN" as const;
}
