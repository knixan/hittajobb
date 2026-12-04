import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export type ScrapedJobHit = {
  id: string;
  url: string;
  title: string;
  company: string;
  location: string | null;
  description: string | null;
  publishedAt: string | null;
  expiresAt?: string | null;
  raw?: Record<string, unknown>;
};

type ScrapedSource = {
  slug: string;
  name: string;
  baseUrl: string;
  kind: "SCRAPER";
};

type SyncScrapedSourceOptions = {
  userId: string;
  profileId: string;
  source: ScrapedSource;
  fetchHits: (profile: {
    roles: string[];
    keywords: string[];
    locations: string[];
  }) => Promise<ScrapedJobHit[]>;
  reason: string;
};

export async function syncScrapedSourceForProfile({
  userId,
  profileId,
  source: sourceConfig,
  fetchHits,
  reason,
}: SyncScrapedSourceOptions) {
  const profile = await prisma.searchProfile.findFirst({
    where: { id: profileId, userId },
    select: {
      id: true,
      roles: true,
      keywords: true,
      locations: true,
      excludedTerms: true,
      maxExperienceYears: true,
      sources: { select: { jobSource: { select: { slug: true } } } },
    },
  });

  if (!profile) throw new Error("Sökprofilen kunde inte hittas.");
  if (
    !profile.sources.some(
      ({ jobSource }) => jobSource.slug === sourceConfig.slug,
    )
  ) {
    throw new Error(`${sourceConfig.name} är inte vald för sökprofilen.`);
  }

  const source = await prisma.jobSource.upsert({
    where: { slug: sourceConfig.slug },
    create: sourceConfig,
    update: {
      name: sourceConfig.name,
      baseUrl: sourceConfig.baseUrl,
      enabled: true,
    },
  });

  const hits = await fetchHits(profile);

  for (const hit of hits) {
    const data = mapHit(hit, source.id);
    const evaluation = evaluateHit(profile, hit, reason);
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

  return { fetched: hits.length, saved: hits.length };
}

function mapHit(
  hit: ScrapedJobHit,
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
    expiresAt: hit.expiresAt ? new Date(hit.expiresAt) : null,
    raw: JSON.parse(JSON.stringify(hit.raw ?? hit)) as Prisma.InputJsonValue,
  };
}

function evaluateHit(
  profile: { excludedTerms: string[]; maxExperienceYears: number | null },
  hit: ScrapedJobHit,
  reason: string,
) {
  const text = `${hit.title}\n${hit.description ?? ""}`.toLocaleLowerCase(
    "sv-SE",
  );
  const excludedTerm = profile.excludedTerms.find((term) =>
    text.includes(term.toLocaleLowerCase("sv-SE")),
  );
  if (excludedTerm) {
    return {
      excluded: true,
      reasons: [`Exkluderad: annonsen innehåller ”${excludedTerm}”.`],
    };
  }

  const experience = extractHighestExperienceRequirement(text);
  if (
    profile.maxExperienceYears !== null &&
    experience !== null &&
    experience > profile.maxExperienceYears
  ) {
    return {
      excluded: true,
      reasons: [
        `Exkluderad: annonsen kräver ${experience} års erfarenhet, över profilens gräns ${profile.maxExperienceYears}.`,
      ],
    };
  }

  return { excluded: false, reasons: [reason] };
}

function extractHighestExperienceRequirement(text: string) {
  const patterns = [
    /(\d{1,2})\s*(?:\+\s*)?år(?:s)?\s+(?:relevant\s+)?(?:arbetslivs)?erfarenhet/giu,
    /(\d{1,2})\s*(?:\+\s*)?years?(?:\s+of)?\s+(?:relevant\s+)?experience/giu,
  ];
  const values = patterns.flatMap((pattern) =>
    [...text.matchAll(pattern)].map((match) => Number(match[1])),
  );
  return values.length > 0 ? Math.max(...values) : null;
}
