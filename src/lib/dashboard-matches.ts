import type { Prisma } from "@/generated/prisma/client";
import type { DashboardFilters } from "@/lib/validation/dashboard-filters";

type DashboardMatchesOptions = {
  userId: string;
  searchProfileId: string;
  filters: Pick<DashboardFilters, "q" | "location" | "source" | "workplace">;
  startOfToday: Date;
  /** Borttagna jobb (fliken Borttagna) i stället för de synliga. */
  removed?: boolean;
};

/**
 * Matchningarna som dashboarden visar med filtren, utom statusfliken. Samma
 * villkor används när listan räknas och när Rensa listan döljer jobb, så att
 * dialogens antal stämmer med det som tas bort.
 */
export function dashboardMatchesWhere({
  userId,
  searchProfileId,
  filters,
  startOfToday,
  removed = false,
}: DashboardMatchesOptions): Prisma.JobMatchWhereInput {
  const { q, location, source, workplace } = filters;

  return {
    searchProfileId,
    searchProfile: { userId },
    hiddenAt: removed ? { not: null } : null,
    job: {
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" as const } },
              { company: { contains: q, mode: "insensitive" as const } },
            ],
          }
        : {}),
      ...(location
        ? { location: { contains: location, mode: "insensitive" as const } }
        : {}),
      ...(source ? { source: { slug: source } } : {}),
    },
    AND: [
      // Utgångna annonser döljs, utom jobb som användaren har sparat eller sökt.
      {
        OR: [
          { job: { expiresAt: null } },
          { job: { expiresAt: { gte: startOfToday } } },
          { progress: { in: ["INTERESTED", "APPLIED"] } },
        ],
      },
      // Källans arbetsform gäller. AI:ns bedömning används bara när källan
      // inte anger någon.
      ...(workplace
        ? [
            {
              OR: [
                { job: { workplaceType: workplace } },
                {
                  workplaceType: workplace,
                  job: { workplaceType: "UNKNOWN" as const },
                },
              ],
            },
          ]
        : []),
    ],
  };
}

/** Början av dagen. Annonser som gick ut tidigare i dag visas fortfarande. */
export function startOfDay(now = new Date()) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  return start;
}

/**
 * Bara fälten som jobbkortet visar (JobCardMatch). Annonsens raw-JSON från
 * källan hämtas aldrig till listan.
 */
export const jobCardMatchSelect = {
  jobId: true,
  searchProfileId: true,
  relevanceScore: true,
  reasons: true,
  workplaceType: true,
  seniority: true,
  techStack: true,
  progress: true,
  job: {
    select: {
      title: true,
      company: true,
      location: true,
      url: true,
      description: true,
      workplaceType: true,
      publishedAt: true,
      firstSeenAt: true,
      expiresAt: true,
      source: { select: { name: true } },
    },
  },
} satisfies Prisma.JobMatchSelect;
