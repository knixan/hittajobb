import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { UserIcon } from "lucide-react";

import { PageHeading } from "@/components/app/page-heading";
import { UserProfileForm } from "@/components/profile/user-profile-form";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Om mig",
};

export default function ProfilePage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        eyebrow="Verktyg"
        title="Om mig"
        description="Används när du skapar personliga brev. Berätta kort om dig och beskriv din erfarenhet, projekt, utbildning, styrkor och vad du söker, så anpassas breven efter dig och annonsen."
        aside={<UserIcon aria-hidden="true" className="size-8" />}
      />
      <div className="max-w-2xl">
        <Suspense
          fallback={
            <p className="text-sm text-muted-foreground">Laddar profil…</p>
          }
        >
          <ProfileFormLoader />
        </Suspense>
      </div>
    </div>
  );
}

async function ProfileFormLoader() {
  const user = await requireCurrentUser();
  // Sessionen är cachad, så Next vet inte att läsningen nedan sker per request.
  await io();
  const profile = await prisma.userProfile.findUnique({
    where: { userId: user.id },
    select: {
      about: true,
      experience: true,
      projects: true,
      education: true,
      strengths: true,
      lookingFor: true,
      tonePreference: true,
    },
  });

  return (
    <UserProfileForm
      about={profile?.about ?? ""}
      experience={profile?.experience ?? ""}
      projects={profile?.projects ?? ""}
      education={profile?.education ?? ""}
      strengths={profile?.strengths ?? ""}
      lookingFor={profile?.lookingFor ?? ""}
      tonePreference={profile?.tonePreference ?? "professionell"}
    />
  );
}
