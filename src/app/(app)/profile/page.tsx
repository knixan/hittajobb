import { Suspense } from "react";
import type { Metadata } from "next";

import { UserProfileForm } from "@/components/profile/user-profile-form";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Min profil",
};

export default function ProfilePage() {
  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-muted-foreground">Verktyg</p>
        <h1 className="text-3xl font-semibold tracking-tight">Min profil</h1>
        <p className="text-muted-foreground">
          Beskriv dig själv för att kunna generera personliga brev anpassade
          till jobbannonser du är intresserad av.
        </p>
      </div>
      <Suspense
        fallback={
          <p className="text-sm text-muted-foreground">Laddar profil…</p>
        }
      >
        <ProfileFormLoader />
      </Suspense>
    </div>
  );
}

async function ProfileFormLoader() {
  const user = await requireCurrentUser();
  const profile = await prisma.userProfile.findUnique({
    where: { userId: user.id },
    select: {
      experience: true,
      strengths: true,
      lookingFor: true,
      tonePreference: true,
    },
  });

  return (
    <UserProfileForm
      experience={profile?.experience ?? ""}
      strengths={profile?.strengths ?? ""}
      lookingFor={profile?.lookingFor ?? ""}
      tonePreference={profile?.tonePreference ?? "professionell"}
    />
  );
}
