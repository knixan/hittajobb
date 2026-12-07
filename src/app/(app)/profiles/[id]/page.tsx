import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";

import { FormCardSkeleton } from "@/components/app/form-card-skeleton";
import { PageHeading } from "@/components/app/page-heading";
import { SearchProfileForm } from "@/components/profiles/search-profile-form";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/session";
import { searchProfileIdSchema } from "@/lib/validation/search-profile";

export const metadata: Metadata = {
  title: "Redigera sökprofil",
};

export default function EditSearchProfilePage({
  params,
}: PageProps<"/profiles/[id]">) {
  return (
    <div className="flex flex-col gap-8">
      <Link
        href="/profiles"
        className={buttonVariants({
          size: "sm",
          variant: "ghost",
          className: "w-fit",
        })}
      >
        <ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
        Alla sökprofiler
      </Link>
      <PageHeading
        eyebrow="Sökprofil"
        title="Redigera sökprofil"
        description="Ändringarna gäller nästa gång jobb hämtas. Olästa jobb från källor du väljer bort tas bort."
        size="compact"
      />
      <Suspense
        fallback={
          <div className="max-w-2xl">
            <FormCardSkeleton
              label="Laddar sökprofilen…"
              fields={6}
              withHeader={false}
            />
          </div>
        }
      >
        {params.then(({ id }) => (
          <EditForm id={id} />
        ))}
      </Suspense>
    </div>
  );
}

async function EditForm({ id }: { id: string }) {
  const parsedId = searchProfileIdSchema.safeParse(id);
  if (!parsedId.success) notFound();

  const user = await requireCurrentUser();
  const profile = await prisma.searchProfile.findFirst({
    where: { id: parsedId.data, userId: user.id },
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
  if (!profile) notFound();

  return (
    <Card className="max-w-2xl">
      <CardContent>
        <SearchProfileForm
          profile={{
            ...profile,
            sourceSlugs: profile.sources.map(({ jobSource }) => jobSource.slug),
          }}
        />
      </CardContent>
    </Card>
  );
}
