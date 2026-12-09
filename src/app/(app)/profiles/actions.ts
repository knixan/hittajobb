"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import {
  claimManualSync,
  claimUserSync,
  userSyncLimitMessage,
} from "@/data/sync-throttle";
import { syncProfileSources } from "@/integrations/shared/sync-registry";
import { getJobSource, type JobSourceSlug } from "@/lib/job-sources";
import { prisma } from "@/lib/prisma";
import { requireCurrentUserForMutation } from "@/lib/session";
import { syncMessage } from "@/lib/sync-message";
import {
  MAX_SEARCH_PROFILES,
  searchProfileIdSchema,
  searchProfileSchema,
} from "@/lib/validation/search-profile";

export type SearchProfileActionState = {
  status: "idle" | "success" | "error";
  message: string;
};

export type SyncProfileActionState = {
  /** throttled: jobben hämtades nyss, försök igen om en stund. */
  status: "idle" | "success" | "warning" | "throttled" | "error";
  message: string;
};

export async function saveSearchProfileAction(
  _previousState: SearchProfileActionState,
  formData: FormData,
): Promise<SearchProfileActionState> {
  const parsed = searchProfileSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    roles: formData.get("roles"),
    keywords: formData.get("keywords"),
    locations: formData.get("locations"),
    workplaceTypes: formData.getAll("workplaceTypes"),
    excludedTerms: formData.get("excludedTerms") ?? "",
    maxExperienceYears: formData.get("maxExperienceYears"),
    sourceSlugs: formData.getAll("sourceSlugs"),
    active: formData.getAll("active").includes("true"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Kontrollera formuläret.",
    };
  }

  const user = await requireCurrentUserForMutation();
  const { id, sourceSlugs, ...data } = parsed.data;

  if (!id) {
    const profileCount = await prisma.searchProfile.count({
      where: { userId: user.id },
    });
    if (profileCount >= MAX_SEARCH_PROFILES) {
      return {
        status: "error",
        message: `Du kan ha högst ${MAX_SEARCH_PROFILES} sökprofiler. Ta bort en profil du inte använder och försök igen.`,
      };
    }
  }
  const sources = await Promise.all(
    sourceSlugs.map((slug) => {
      const source = getJobSource(slug as JobSourceSlug);
      const defaults = {
        slug: source.slug,
        name: source.name,
        baseUrl: source.baseUrl,
        kind: source.kind,
      };
      return prisma.jobSource.upsert({
        where: { slug },
        create: defaults,
        update: {},
        select: { id: true },
      });
    }),
  );

  if (id) {
    const ownedProfile = await prisma.searchProfile.findFirst({
      where: { id, userId: user.id },
      select: { id: true },
    });
    if (!ownedProfile) {
      return { status: "error", message: "Sökprofilen kunde inte hittas." };
    }

    await prisma.$transaction([
      prisma.searchProfile.update({ where: { id }, data }),
      prisma.searchProfileSource.deleteMany({ where: { searchProfileId: id } }),
      prisma.searchProfileSource.createMany({
        data: sources.map((source) => ({
          searchProfileId: id,
          jobSourceId: source.id,
        })),
      }),
      // Olästa jobb från källor som inte längre är valda tas bort. Jobb som
      // användaren har agerat på (läst, intressant, sökt, inte aktuellt) sparas.
      prisma.jobMatch.deleteMany({
        where: {
          searchProfileId: id,
          progress: "UNREAD",
          hiddenAt: null,
          job: { source: { slug: { notIn: sourceSlugs } } },
        },
      }),
    ]);

    revalidatePath("/profiles");
    revalidatePath("/dashboard");
    // Redigering sker på en egen sida – tillbaka till listan när det är sparat.
    redirect("/profiles");
  }

  const openJobs = formData.get("openJobs") === "true";
  // Hämtningen räknas mot användarens timgräns. Är den nådd skapas profilen
  // ändå, utan hämtning, och jobben kan hämtas med knappen senare.
  const fetchJobs = openJobs && (await claimUserSync(user.id)).status === "ok";
  const profile = await prisma.searchProfile.create({
    data: {
      ...data,
      userId: user.id,
      // Hämtningen nedan räknas som en manuell hämtning (spärren i Hämta jobb).
      lastSyncRequestedAt: fetchJobs ? new Date() : null,
      sources: {
        create: sources.map((source) => ({ jobSourceId: source.id })),
      },
    },
    select: { id: true },
  });

  revalidatePath("/profiles");
  revalidatePath("/dashboard");

  // Från sökprofilsformuläret: hämta jobb direkt och visa dem. Ett fel i en
  // källa stoppar inte skapandet – användaren kan hämta igen från Jobb-sidan.
  if (openJobs) {
    if (fetchJobs) {
      await syncProfileSources(user.id, profile.id).catch(() => null);
    }
    redirect(`/dashboard?profile=${profile.id}`);
  }

  return { status: "success", message: "Sökprofilen har skapats." };
}

export async function deleteSearchProfileAction(formData: FormData) {
  const parsedId = searchProfileIdSchema.safeParse(formData.get("id"));

  if (!parsedId.success) {
    return;
  }

  const user = await requireCurrentUserForMutation();
  await prisma.searchProfile.deleteMany({
    where: { id: parsedId.data, userId: user.id },
  });

  revalidatePath("/profiles");
  revalidatePath("/dashboard");
}

const setActiveSchema = z.object({
  id: searchProfileIdSchema,
  active: z.enum(["true", "false"]).transform((value) => value === "true"),
});

/** Pausar eller aktiverar en sökprofil. Pausade profiler hämtas inte av cron. */
export async function setSearchProfileActiveAction(formData: FormData) {
  const parsed = setActiveSchema.safeParse({
    id: formData.get("id"),
    active: formData.get("active"),
  });
  if (!parsed.success) return;

  const user = await requireCurrentUserForMutation();
  await prisma.searchProfile.updateMany({
    where: { id: parsed.data.id, userId: user.id },
    data: { active: parsed.data.active },
  });

  revalidatePath("/profiles");
  revalidatePath("/dashboard");
}

export async function syncSearchProfileAction(
  _previousState: SyncProfileActionState,
  formData: FormData,
): Promise<SyncProfileActionState> {
  const parsedId = searchProfileIdSchema.safeParse(formData.get("id"));
  if (!parsedId.success) {
    return { status: "error", message: "Sökprofilen kunde inte hittas." };
  }

  const user = await requireCurrentUserForMutation();
  const claim = await claimManualSync(user.id, parsedId.data);
  if (claim.status === "not-found") {
    return { status: "error", message: "Sökprofilen kunde inte hittas." };
  }
  if (claim.status === "too-soon") {
    return {
      status: "throttled",
      message: `Jobben hämtades nyss. Försök igen om ${claim.retryInMinutes} ${claim.retryInMinutes === 1 ? "minut" : "minuter"}.`,
    };
  }
  // Efter profilens spärr, så att ett dubbelklick inte förbrukar timgränsen.
  const userLimit = await claimUserSync(user.id);
  if (userLimit.status === "limited") {
    return {
      status: "throttled",
      message: userSyncLimitMessage(userLimit.retryInMinutes),
    };
  }

  const result = await syncProfileSources(user.id, parsedId.data);

  if (!result) {
    return { status: "error", message: "Sökprofilen kunde inte hittas." };
  }

  revalidatePath("/profiles");
  revalidatePath("/dashboard");

  return syncMessage(result);
}
