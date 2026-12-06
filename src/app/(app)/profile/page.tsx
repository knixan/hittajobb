import { Suspense } from "react";
import type { Metadata } from "next";
import { UserIcon } from "lucide-react";

import { PageHeading } from "@/components/app/page-heading";
import { UserProfileForm } from "@/components/profile/user-profile-form";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Min profil",
};

export default function ProfilePage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        eyebrow="Verktyg"
        title="Min profil"
        description="Beskriv dig själv för att kunna generera personliga brev anpassade till jobbannonser du är intresserad av."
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
  const profile = await prisma.userProfile.findUnique({
    where: { userId: user.id },
    select: {
      experience: true,
      education: true,
      strengths: true,
      lookingFor: true,
      tonePreference: true,
    },
  });

  return (
    <UserProfileForm
      experience={profile?.experience ?? ""}
      education={profile?.education ?? ""}
      strengths={profile?.strengths ?? ""}
      lookingFor={profile?.lookingFor ?? ""}
      tonePreference={profile?.tonePreference ?? "professionell"}
    />
  );
}
