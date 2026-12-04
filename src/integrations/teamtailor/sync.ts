import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import {
  searchTeamtailorSite,
  TEAMTAILOR_SITES,
  type TeamtailorHit,
} from "@/integrations/teamtailor/client";
import { prisma } from "@/lib/prisma";

const SOURCE = {
  slug: "teamtailor",
  name: "Teamtailor-karriärsidor",
  baseUrl: "https://www.teamtailor.com",
  kind: "SCRAPER" as const,
};

export async function syncTeamtailorForProfile(
  userId: string,
  profileId: string,
) {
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
  if (!profile) throw new Error("Sökprofilen kunde inte hittas.");
  if (
    !profile.sources.some(({ jobSource }) => jobSource.slug === SOURCE.slug)
  ) {
    throw new Error("Teamtailor är inte vald för den här sökprofilen.");
  }

  const source = await prisma.jobSource.upsert({
    where: { slug: SOURCE.slug },
    create: SOURCE,
    update: { name: SOURCE.name, baseUrl: SOURCE.baseUrl, enabled: true },
  });
  const results = await Promise.allSettled(
    TEAMTAILOR_SITES.map((site) =>
      searchTeamtailorSite(site, {
        keywords: [...profile.roles, ...profile.keywords],
        locations: profile.locations,
      }),
    ),
  );
  const hits = new Map<string, TeamtailorHit>();
  for (const result of results) {
    if (result.status === "fulfilled") {
      for (const hit of result.value.hits) hits.set(hit.id, hit);
    }
  }

  for (const hit of hits.values()) {
    const excluded = profile.excludedTerms.some((term) =>
      `${hit.title}\n${hit.description ?? ""}`
        .toLocaleLowerCase("sv-SE")
        .includes(term.toLocaleLowerCase("sv-SE")),
    );
    const data = mapTeamtailorHit(hit, source.id);
    const job = await prisma.job.upsert({
      where: {
        sourceId_externalId: { sourceId: source.id, externalId: hit.id },
      },
      create: data,
      update: { ...data, firstSeenAt: undefined, lastSeenAt: new Date() },
      select: { id: true },
    });
    await prisma.jobMatch.upsert({
      where: {
        searchProfileId_jobId: { searchProfileId: profile.id, jobId: job.id },
      },
      create: {
        searchProfileId: profile.id,
        jobId: job.id,
        reasons: [
          excluded
            ? "Exkluderad: matchade ett exkluderingsvillkor."
            : "Matchade Teamtailor-profilens roller, nyckelord och plats.",
        ],
        progress: excluded ? "DISMISSED" : "UNREAD",
        relevanceScore: excluded ? 0 : null,
      },
      update: excluded
        ? {
            reasons: ["Exkluderad: matchade ett exkluderingsvillkor."],
            progress: "DISMISSED",
            relevanceScore: 0,
          }
        : {
            reasons: [
              "Matchade Teamtailor-profilens roller, nyckelord och plats.",
            ],
          },
    });
  }

  return { fetched: hits.size, saved: hits.size };
}

export function mapTeamtailorHit(
  hit: TeamtailorHit,
  sourceId: string,
): Prisma.JobUncheckedCreateInput {
  return {
    sourceId,
    externalId: hit.id,
    title: hit.title,
    company: hit.company,
    location: hit.location,
    description: hit.description,
    url: hit.url,
    employmentType: hit.employmentType,
    workplaceType: hit.workplaceType,
    techStack: [],
    publishedAt: parseDate(hit.publishedAt),
    expiresAt: parseDate(hit.expiresAt),
    raw: JSON.parse(JSON.stringify(hit)) as Prisma.InputJsonValue,
  };
}

function parseDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
