import { Suspense } from "react";
import type { Metadata } from "next";
import { RefreshCwIcon, SearchIcon, Trash2Icon } from "lucide-react";

import {
  deleteSearchProfileAction,
  syncSearchProfileAction,
} from "@/app/(app)/profiles/actions";
import { SearchProfileForm } from "@/components/profiles/search-profile-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Sökprofiler",
};

export default function ProfilesPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-muted-foreground">Bevakningar</p>
        <h1 className="text-3xl font-semibold tracking-tight">Sökprofiler</h1>
        <p className="max-w-2xl text-muted-foreground">
          Beskriv vilka roller och platser du vill bevaka. Profilerna används
          när nya jobb hämtas och rankas.
        </p>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <SearchIcon
            aria-hidden="true"
            className="size-5 text-muted-foreground"
          />
          <CardTitle>Ny sökprofil</CardTitle>
          <CardDescription>
            Du kan finjustera profilen när som helst.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SearchProfileForm />
        </CardContent>
      </Card>

      <Suspense
        fallback={
          <p className="text-sm text-muted-foreground">Laddar sökprofiler…</p>
        }
      >
        <ProfileList />
      </Suspense>
    </div>
  );
}

async function ProfileList() {
  const user = await requireCurrentUser();
  const profiles = await prisma.searchProfile.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      name: true,
      roles: true,
      keywords: true,
      locations: true,
      workplaceTypes: true,
      excludedTerms: true,
      maxExperienceYears: true,
      sources: { select: { jobSource: { select: { slug: true } } } },
      active: true,
    },
  });

  if (profiles.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center">
        <p className="font-medium">Inga sökprofiler ännu</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Skapa din första profil i formuläret ovan.
        </p>
      </div>
    );
  }

  return (
    <section
      className="grid gap-4 lg:grid-cols-2"
      aria-label="Dina sökprofiler"
    >
      {profiles.map((profile) => (
        <Card key={profile.id}>
          <CardHeader>
            <CardTitle>{profile.name}</CardTitle>
            <CardDescription>
              {profile.roles.join(" · ")} — {profile.locations.join(" · ")}
            </CardDescription>
            <CardAction>
              <Badge variant={profile.active ? "secondary" : "outline"}>
                {profile.active ? "Aktiv" : "Pausad"}
              </Badge>
            </CardAction>
          </CardHeader>
          <CardContent>
            <SearchProfileForm
              profile={{
                ...profile,
                sourceSlugs: profile.sources.map(
                  ({ jobSource }) => jobSource.slug,
                ),
              }}
            />
          </CardContent>
          <CardFooter className="justify-between">
            <form action={syncSearchProfileAction}>
              <input type="hidden" name="id" value={profile.id} />
              <Button type="submit" size="sm" variant="outline">
                <RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
                Hämta jobb
              </Button>
            </form>
            <form action={deleteSearchProfileAction}>
              <input type="hidden" name="id" value={profile.id} />
              <Button type="submit" size="sm" variant="destructive">
                <Trash2Icon data-icon="inline-start" aria-hidden="true" />
                Ta bort
              </Button>
            </form>
          </CardFooter>
        </Card>
      ))}
    </section>
  );
}
