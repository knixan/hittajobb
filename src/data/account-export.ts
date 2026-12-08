import "server-only";

import { prisma } from "@/lib/prisma";

/**
 * Allt som hör till användaren, för GDPR-rätten till tillgång och
 * dataportabilitet. Uttryckliga select: lösenordshash, sessionstoken,
 * den krypterade Gemini-nyckeln och annonsernas råsvar tas aldrig med.
 */
export async function getAccountExport(userId: string) {
  const [
    user,
    userProfile,
    searchProfiles,
    jobMatches,
    jobSiteLinks,
    jobApplications,
    sessions,
    geminiCredential,
    aiRequests,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        email: true,
        emailVerified: true,
        createdAt: true,
        // Satt av en admin. Ingår så att användaren ser allt som sparats.
        role: true,
        banned: true,
        banReason: true,
      },
    }),
    prisma.userProfile.findUnique({
      where: { userId },
      select: {
        about: true,
        experience: true,
        projects: true,
        education: true,
        strengths: true,
        lookingFor: true,
        tonePreference: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.searchProfile.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        roles: true,
        keywords: true,
        locations: true,
        workplaceTypes: true,
        excludedTerms: true,
        maxExperienceYears: true,
        active: true,
        lastSyncedAt: true,
        createdAt: true,
        updatedAt: true,
        sources: { select: { jobSource: { select: { name: true } } } },
      },
    }),
    prisma.jobMatch.findMany({
      where: { searchProfile: { userId } },
      orderBy: { matchedAt: "desc" },
      select: {
        searchProfileId: true,
        relevanceScore: true,
        reasons: true,
        workplaceType: true,
        seniority: true,
        techStack: true,
        progress: true,
        filterExcluded: true,
        hiddenAt: true,
        matchedAt: true,
        job: {
          select: {
            title: true,
            company: true,
            location: true,
            url: true,
            publishedAt: true,
            source: { select: { name: true } },
          },
        },
      },
    }),
    prisma.jobSiteLink.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      select: { name: true, url: true, createdAt: true },
    }),
    prisma.jobApplication.findMany({
      where: { userId },
      orderBy: { appliedAt: "desc" },
      select: {
        title: true,
        company: true,
        location: true,
        url: true,
        status: true,
        notes: true,
        appliedAt: true,
        fromApp: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.session.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: {
        createdAt: true,
        expiresAt: true,
        ipAddress: true,
        userAgent: true,
      },
    }),
    prisma.geminiCredential.findUnique({
      where: { userId },
      select: { lastFour: true, validatedAt: true, createdAt: true },
    }),
    prisma.aiRequest.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    }),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    account: user,
    aboutMe: userProfile,
    searchProfiles: searchProfiles.map(({ sources, ...profile }) => ({
      ...profile,
      sources: sources.map((source) => source.jobSource.name),
    })),
    jobMatches: jobMatches.map(({ job, ...match }) => ({
      ...match,
      job: {
        title: job.title,
        company: job.company,
        location: job.location,
        url: job.url,
        publishedAt: job.publishedAt,
        source: job.source.name,
      },
    })),
    jobSiteLinks,
    jobApplications,
    sessions,
    geminiKey: geminiCredential
      ? { configured: true, ...geminiCredential }
      : { configured: false },
    aiRequests,
  };
}
