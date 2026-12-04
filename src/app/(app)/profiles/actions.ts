"use server";

import "server-only";

import { revalidatePath } from "next/cache";

import { syncItjobbForProfile } from "@/integrations/itjobb/sync";
import { syncMunicipalitiesForProfile } from "@/integrations/kommun/sync";
import { syncPlatsbankenForProfile } from "@/integrations/platsbanken/sync";
import { syncTeamtailorForProfile } from "@/integrations/teamtailor/sync";
import { syncVakanserForProfile } from "@/integrations/vakanser/sync";
import { getJobSource, type JobSourceSlug } from "@/lib/job-sources";
import { prisma } from "@/lib/prisma";
import { requireCurrentUserForMutation } from "@/lib/session";
import {
  searchProfileIdSchema,
  searchProfileSchema,
} from "@/lib/validation/search-profile";

export type SearchProfileActionState = {
  status: "idle" | "success" | "error";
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
        update: { enabled: true },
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
    ]);
  } else {
    await prisma.searchProfile.create({
      data: {
        ...data,
        userId: user.id,
        sources: {
          create: sources.map((source) => ({ jobSourceId: source.id })),
        },
      },
    });
  }

  revalidatePath("/profiles");
  revalidatePath("/dashboard");

  return {
    status: "success",
    message: id ? "Sökprofilen har uppdaterats." : "Sökprofilen har skapats.",
  };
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

export async function syncSearchProfileAction(formData: FormData) {
  const parsedId = searchProfileIdSchema.safeParse(formData.get("id"));
  if (!parsedId.success) return;

  const user = await requireCurrentUserForMutation();
  const profile = await prisma.searchProfile.findFirst({
    where: { id: parsedId.data, userId: user.id },
    select: {
      sources: { select: { jobSource: { select: { slug: true } } } },
    },
  });

  if (!profile) return;

  const slugs = profile.sources.map(({ jobSource }) => jobSource.slug);
  const results = await Promise.allSettled([
    slugs.includes("platsbanken")
      ? syncPlatsbankenForProfile(user.id, parsedId.data)
      : Promise.resolve(null),
    slugs.includes("itjobb")
      ? syncItjobbForProfile(user.id, parsedId.data)
      : Promise.resolve(null),
    slugs.includes("teamtailor")
      ? syncTeamtailorForProfile(user.id, parsedId.data)
      : Promise.resolve(null),
    slugs.includes("kommun")
      ? syncMunicipalitiesForProfile(user.id, parsedId.data)
      : Promise.resolve(null),
    slugs.includes("vakanser")
      ? syncVakanserForProfile(user.id, parsedId.data)
      : Promise.resolve(null),
  ]);

  const errors = results
    .filter((r): r is PromiseRejectedResult => r.status === "rejected")
    .map((r) => (r.reason instanceof Error ? r.reason.message : "Okänt fel"));

  revalidatePath("/profiles");
  revalidatePath("/dashboard");

  if (errors.length > 0) {
    throw new Error(`Synkfel: ${errors.join("; ")}`);
  }
}
