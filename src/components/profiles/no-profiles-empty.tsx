import Link from "next/link";
import { FileTextIcon, PlusIcon, SearchIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

type NoProfilesEmptyProps = {
  title: string;
  description: string;
};

/** Tomt läge när användaren saknar sökprofiler: skapa själv eller från CV. */
export function NoProfilesEmpty({ title, description }: NoProfilesEmptyProps) {
  return (
    <Empty className="border bg-card">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchIcon aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent className="flex-row flex-wrap justify-center">
        <Link href="/profiles?tab=new" className={buttonVariants()}>
          <PlusIcon data-icon="inline-start" aria-hidden="true" />
          Skapa sökprofil
        </Link>
        <Link
          href="/profiles?tab=cv"
          className={buttonVariants({ variant: "outline" })}
        >
          <FileTextIcon data-icon="inline-start" aria-hidden="true" />
          Skapa från CV
        </Link>
      </EmptyContent>
    </Empty>
  );
}
