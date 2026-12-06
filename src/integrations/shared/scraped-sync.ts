import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { mapWithConcurrency } from "@/integrations/shared/concurrency";
import { evaluateHit, searchLocations } from "@/integrations/shared/evaluation";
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
  employmentType?: string | null;
  workplaceType?: "REMOTE" | "HYBRID" | "ONSITE" | "UNKNOWN";
  raw?: Record<string, unknown>;
};

/**
 * Träffarna från en källa. `complete: false` betyder att en del av källan inte
 * svarade (t.ex. en av flera kommunsidor), så jobb som saknas är inte borta.
 */
export type FetchedHits = { hits: ScrapedJobHit[]; complete: boolean };

type ScrapedSource = {
  slug: string;
  name: string;
  baseUrl: string;
  kind: "API" | "SCRAPER";
};

type SyncScrapedSourceOptions = {
  userId: string;
  profileId: string;
  source: ScrapedSource;
  /** Får profilens orter utan arbetsformer som "Remote". */
  fetchHits: (profile: {
    roles: string[];
    keywords: string[];
    locations: string[];
  }) => Promise<ScrapedJobHit[] | FetchedHits>;
  /**
   * Ta bort olästa matchningar som inte kom med i den här synken. Bara för
   * källor som alltid returnerar hela listan (annars försvinner jobb som bara
   * hamnade utanför en sida). Hoppas över när källan svarade ofullständigt.
   */
  removeStaleUnreadMatches?: boolean;
};

/** Olästa jobb som inte setts på så här länge räknas som borttagna hos källan. */
export const STALE_AFTER_DAYS = 7;

const DATABASE_CONCURRENCY = 5;

export async function syncScrapedSourceForProfile({
  userId,
  profileId,
  source: sourceConfig,
  fetchHits,
  removeStaleUnreadMatches = false,
}: SyncScrapedSourceOptions) {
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

  const fetched = await fetchHits({
    roles: profile.roles,
    keywords: profile.keywords,
    locations: searchLocations(profile.locations),
  });
  const { hits, complete } = Array.isArray(fetched)
    ? { hits: fetched, complete: true }
    : fetched;

  // Profilens matchningar från källan sedan tidigare, för att kunna säga hur
  // många jobb som är nya och hur många användaren redan har tagit bort.
  const existingMatches = await prisma.jobMatch.findMany({
    where: { searchProfileId: profile.id, job: { sourceId: source.id } },
    select: { hiddenAt: true, job: { select: { externalId: true } } },
  });
  const hiddenByExternalId = new Map(
    existingMatches.map((match) => [
      match.job.externalId,
      match.hiddenAt !== null,
    ]),
  );
  const counts = { new: 0, hidden: 0, excluded: 0 };

  // Några träffar åt gången: hundratals annonser i följd tar för lång tid.
  const currentJobIds = await mapWithConcurrency(
    hits,
    DATABASE_CONCURRENCY,
    async (hit) => {
      const data = mapHit(hit, source.id);
      const evaluation = evaluateHit(profile, hit);
      const hidden = hiddenByExternalId.get(hit.id);
      if (hidden) counts.hidden += 1;
      else if (evaluation.excluded) counts.excluded += 1;
      else if (hidden === undefined) counts.new += 1;
      const job = await prisma.job.upsert({
        where: {
          sourceId_externalId: { sourceId: source.id, externalId: hit.id },
        },
        create: data,
        update: { ...data, firstSeenAt: undefined, lastSeenAt: new Date() },
        select: { id: true },
      });

      // Synken rör aldrig användarens status (progress) eller dolda jobb.
      // Den sätter bara om profilens filter utesluter jobbet.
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
          keywordScore: evaluation.keywordScore,
          filterExcluded: evaluation.excluded,
        },
        update: {
          keywordScore: evaluation.keywordScore,
          filterExcluded: evaluation.excluded,
          // En utesluten matchning visar varför. AI:ns ranking gäller inte
          // längre, så den rankas om när jobbet tas med igen.
          ...(evaluation.excluded
            ? { reasons: evaluation.reasons, relevanceScore: null }
            : {}),
        },
      });

      if (!evaluation.excluded) {
        // Nyckelordsskälen skriver aldrig över AI:ns skäl.
        await prisma.jobMatch.updateMany({
          where: {
            searchProfileId: profile.id,
            jobId: job.id,
            relevanceScore: null,
          },
          data: { reasons: evaluation.reasons },
        });
      }
      return job.id;
    },
  );

  if (removeStaleUnreadMatches && complete) {
    await prisma.jobMatch.deleteMany({
      where: {
        searchProfileId: profile.id,
        progress: "UNREAD",
        // Dolda matchningar sparas, annars dyker jobbet upp igen om det återkommer.
        hiddenAt: null,
        job: { sourceId: source.id },
        ...(currentJobIds.length > 0
          ? { jobId: { notIn: currentJobIds } }
          : {}),
      },
    });
  }

  await removeExpiredUnreadMatches(profile.id, source.id);

  return { fetched: hits.length, saved: hits.length, ...counts };
}

/**
 * Resultatet av en synk mot en källa. `new` är jobb som kom in i listan för
 * första gången, `hidden` jobb som användaren redan har tagit bort och
 * `excluded` jobb som profilens filter utesluter.
 */
export type SourceSyncResult = Awaited<
  ReturnType<typeof syncScrapedSourceForProfile>
>;

/**
 * Tar bort olästa matchningar vars annons har gått ut eller inte setts hos
 * källan på STALE_AFTER_DAYS dagar. Lästa, intressanta, sökta, inte aktuella
 * och dolda jobb rörs inte.
 */
export async function removeExpiredUnreadMatches(
  searchProfileId: string,
  sourceId: string,
  now = new Date(),
) {
  const staleBefore = new Date(
    now.getTime() - STALE_AFTER_DAYS * 24 * 60 * 60 * 1000,
  );
  await prisma.jobMatch.deleteMany({
    where: {
      searchProfileId,
      progress: "UNREAD",
      hiddenAt: null,
      job: {
        sourceId,
        OR: [{ lastSeenAt: { lt: staleBefore } }, { expiresAt: { lt: now } }],
      },
    },
  });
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
    employmentType: hit.employmentType ?? null,
    workplaceType: hit.workplaceType ?? "UNKNOWN",
    publishedAt: parseDate(hit.publishedAt),
    expiresAt: parseDate(hit.expiresAt),
    raw: (hit.raw ?? hit) as Prisma.InputJsonValue,
  };
}

function parseDate(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
