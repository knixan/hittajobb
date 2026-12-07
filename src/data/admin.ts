import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import {
  ADMIN_USERS_PAGE_SIZE,
  type AdminUsersSearch,
} from "@/lib/validation/admin";

const DAY_MS = 24 * 60 * 60 * 1000;

function daysAgo(now: Date, days: number) {
  return new Date(now.getTime() - days * DAY_MS);
}

export type AdminOverview = Awaited<ReturnType<typeof getAdminOverview>>;

/**
 * Siffror för hela tjänsten på /admin. Bara antal och datum, aldrig innehåll.
 * Kontrollerar själv att anroparen är admin.
 */
export async function getAdminOverview() {
  await requireAdmin();
  const now = new Date();

  const [
    usersTotal,
    usersLast7Days,
    usersLast30Days,
    usersWithGeminiKey,
    usersBanned,
    profilesTotal,
    profilesActive,
    profilesNeverSynced,
    oldestSync,
    jobSources,
    jobsBySource,
    matchesTotal,
    matchesClassified,
    aiRequestsLast24Hours,
    aiRequestsLast7Days,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: daysAgo(now, 7) } } }),
    prisma.user.count({ where: { createdAt: { gte: daysAgo(now, 30) } } }),
    prisma.geminiCredential.count(),
    prisma.user.count({ where: { banned: true } }),
    prisma.searchProfile.count(),
    prisma.searchProfile.count({ where: { active: true } }),
    prisma.searchProfile.count({
      where: { active: true, lastSyncedAt: null },
    }),
    prisma.searchProfile.aggregate({
      where: { active: true, lastSyncedAt: { not: null } },
      _min: { lastSyncedAt: true },
    }),
    prisma.jobSource.findMany({
      orderBy: { name: "asc" },
      select: { id: true, slug: true, name: true, enabled: true },
    }),
    prisma.job.groupBy({
      by: ["sourceId"],
      _count: { _all: true },
      _max: { lastSeenAt: true },
    }),
    prisma.jobMatch.count(),
    prisma.jobMatch.count({ where: { relevanceScore: { not: null } } }),
    prisma.aiRequest.count({ where: { createdAt: { gte: daysAgo(now, 1) } } }),
    prisma.aiRequest.count({ where: { createdAt: { gte: daysAgo(now, 7) } } }),
  ]);

  const jobStats = new Map(jobsBySource.map((row) => [row.sourceId, row]));

  return {
    users: {
      total: usersTotal,
      last7Days: usersLast7Days,
      last30Days: usersLast30Days,
      withGeminiKey: usersWithGeminiKey,
      banned: usersBanned,
    },
    profiles: {
      total: profilesTotal,
      active: profilesActive,
      neverSynced: profilesNeverSynced,
      oldestSyncAt: oldestSync._min.lastSyncedAt,
    },
    sources: jobSources.map((source) => ({
      slug: source.slug,
      name: source.name,
      enabled: source.enabled,
      jobs: jobStats.get(source.id)?._count._all ?? 0,
      lastSeenAt: jobStats.get(source.id)?._max.lastSeenAt ?? null,
    })),
    matches: { total: matchesTotal, classified: matchesClassified },
    aiRequests: {
      last24Hours: aiRequestsLast24Hours,
      last7Days: aiRequestsLast7Days,
    },
  };
}

export type AdminUserRow = Awaited<
  ReturnType<typeof listUsersForAdmin>
>["users"][number];

/**
 * En sida av användarlistan på /admin, nyast först. Bara kontouppgifter och
 * antal: aldrig sökprofilernas innehåll, Om mig, nyckel, lösenord eller token.
 * Kontrollerar själv att anroparen är admin.
 */
export async function listUsersForAdmin({ q, page }: AdminUsersSearch) {
  await requireAdmin();
  const since = daysAgo(new Date(), 30);

  const where: Prisma.UserWhereInput = q
    ? {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};

  const total = await prisma.user.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / ADMIN_USERS_PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);

  const users = await prisma.user.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    skip: (currentPage - 1) * ADMIN_USERS_PAGE_SIZE,
    take: ADMIN_USERS_PAGE_SIZE,
    select: {
      id: true,
      name: true,
      email: true,
      emailVerified: true,
      createdAt: true,
      role: true,
      banned: true,
      banReason: true,
      geminiCredential: { select: { id: true } },
      sessions: {
        select: { updatedAt: true },
        orderBy: { updatedAt: "desc" },
        take: 1,
      },
      _count: {
        select: {
          searchProfiles: true,
          aiRequests: { where: { createdAt: { gte: since } } },
        },
      },
    },
  });

  return {
    total,
    page: currentPage,
    pageCount,
    users: users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
      role: user.role,
      banned: user.banned === true,
      banReason: user.banReason,
      hasGeminiKey: user.geminiCredential !== null,
      lastActiveAt: user.sessions[0]?.updatedAt ?? null,
      searchProfiles: user._count.searchProfiles,
      aiRequestsLast30Days: user._count.aiRequests,
    })),
  };
}
