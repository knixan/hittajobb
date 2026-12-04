import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { searchItjobb, type ItjobbHit } from "@/integrations/itjobb/client";
import { prisma } from "@/lib/prisma";

const ITJOBB_SOURCE = {
  slug: "itjobb",
  name: "ITjobb.se",
  baseUrl: "https://itjobb.se",
  kind: "SCRAPER" as const,
};

export type ItjobbSyncResult = {
  fetched: number;
  saved: number;
};

export async function syncItjobbForProfile(
  userId: string,
  profileId: string,
): Promise<ItjobbSyncResult> {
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
  if (!profile.sources.some(({ jobSource }) => jobSource.slug === "itjobb")) {
    throw new Error("ITjobb.se är inte vald för den här sökprofilen.");
  }

  const source = await prisma.jobSource.upsert({
    where: { slug: ITJOBB_SOURCE.slug },
    create: ITJOBB_SOURCE,
    update: {
      name: ITJOBB_SOURCE.name,
      baseUrl: ITJOBB_SOURCE.baseUrl,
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

  const hitsById = new Map<string, ItjobbHit>();
  const locations =
    profile.locations.length > 0 ? profile.locations : [undefined];

  for (const location of locations) {
    const result = await searchItjobb({
      keywords: [...profile.roles, ...profile.keywords],
      location,
    });

    for (const hit of result.hits) {
      hitsById.set(hit.id, hit);
    }
  }

  for (const hit of hitsById.values()) {
    const data = mapItjobbHit(hit, source.id);
    const excluded = isExcluded(profile, hit);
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

    if (!excluded) {
      await prisma.jobMatch.updateMany({
        where: {
          searchProfileId: profile.id,
          jobId: job.id,
          progress: "DISMISSED",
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
        reasons: excluded
          ? ["Exkluderad: matchade ett exkluderingsvillkor."]
          : ["Hämtad från ITjobb.se via profilens sökfråga."],
        progress: excluded ? "DISMISSED" : "UNREAD",
        relevanceScore: excluded ? 0 : null,
      },
      update: {},
    });
  }

  return { fetched: hitsById.size, saved: hitsById.size };
}

function mapItjobbHit(
  hit: ItjobbHit,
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
    employmentType: null,
    workplaceType: "UNKNOWN",
    techStack: [],
    publishedAt: hit.publishedAt ? new Date(hit.publishedAt) : null,
    expiresAt: null,
    raw: JSON.parse(JSON.stringify(hit)) as Prisma.InputJsonValue,
  };
}

function isExcluded(
  profile: { excludedTerms: string[]; maxExperienceYears: number | null },
  hit: ItjobbHit,
): boolean {
  const text = `${hit.title}\n${hit.description ?? ""}`.toLocaleLowerCase(
    "sv-SE",
  );
  return profile.excludedTerms.some((term) =>
    text.includes(term.toLocaleLowerCase("sv-SE")),
  );
}
