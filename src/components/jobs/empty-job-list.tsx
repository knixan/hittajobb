import Link from "next/link";
import {
  ArrowRightIcon,
  CircleSlashIcon,
  FilterXIcon,
  InboxIcon,
  SendIcon,
  StarIcon,
  Trash2Icon,
  type LucideIcon,
} from "lucide-react";

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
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
  const Icon = EMPTY_ICONS[tab];

  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Icon aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>{EMPTY_TITLES[tab]}</EmptyTitle>
        <EmptyDescription>{emptyDescription(tab)}</EmptyDescription>
      </EmptyHeader>
      {tab === "new" && removedCount > 0 ? (
        <EmptyContent>
          <p>
            {removedCount} jobb har du tagit bort.{" "}
            <Link
              href={removedHref}
              className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
            >
              Visa borttagna
              <ArrowRightIcon aria-hidden="true" className="size-3.5" />
            </Link>
          </p>
        </EmptyContent>
      ) : null}
    </Empty>
  );
}

const EMPTY_ICONS: Record<StatusTab, LucideIcon> = {
  new: InboxIcon,
  interested: StarIcon,
  applied: SendIcon,
  dismissed: CircleSlashIcon,
  excluded: FilterXIcon,
  removed: Trash2Icon,
};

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
