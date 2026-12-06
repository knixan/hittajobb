import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

import type { StatusTab } from "@/lib/job-status";

type EmptyJobListProps = {
  tab: StatusTab;
  /** Antal borttagna jobb. Visas som länk när Nya är tom. */
  removedCount: number;
  removedHref: string;
};

/** Tom flik på dashboarden, med en förklaring som passar fliken. */
export function EmptyJobList({
  tab,
  removedCount,
  removedHref,
}: EmptyJobListProps) {
  return (
    <div className="rounded-xl border border-dashed p-8 text-center">
      <p className="font-medium">{EMPTY_TITLES[tab]}</p>
      <p className="mt-1 text-sm text-muted-foreground">
        {emptyDescription(tab)}
      </p>
      {tab === "new" && removedCount > 0 ? (
        <p className="mt-3 text-sm">
          {removedCount} jobb har du tagit bort.{" "}
          <Link
            href={removedHref}
            className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
          >
            Visa borttagna
            <ArrowRightIcon aria-hidden="true" className="size-3.5" />
          </Link>
        </p>
      ) : null}
    </div>
  );
}

const EMPTY_TITLES: Record<StatusTab, string> = {
  new: "Inga nya jobb matchar filtret",
  interested: "Inga intressanta jobb ännu",
  applied: "Inga sökta jobb ännu",
  dismissed: "Inga jobb markerade som inte aktuella",
  excluded: "Inga jobb exkluderade av profilens filter",
  removed: "Inga borttagna jobb",
};

function emptyDescription(tab: StatusTab) {
  if (tab === "new") {
    return "Hämta nya jobb med knappen ovan eller ändra filtren.";
  }
  if (tab === "removed") {
    return "Jobb du tar bort från listan hamnar här, så att du kan ta tillbaka dem.";
  }
  return "Ändra status på ett jobb under Nya så hamnar det här.";
}
