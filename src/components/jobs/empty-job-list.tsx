import Link from "next/link";
import {
  ArrowRightIcon,
  CircleSlashIcon,
  DownloadIcon,
  FilterIcon,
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
import type { NewTabEmptyReason } from "@/lib/dashboard-matches";
import type { StatusTab } from "@/lib/job-status";

type EmptyJobListProps = {
  tab: StatusTab;
  /** Varför Nya är tom. Styr rubrik och text för fliken Nya. */
  newReason: NewTabEmptyReason;
  /** Profilens redigeringssida. Visas när Nya är tom utan filter. */
  editProfileHref: string;
  /** Antal borttagna jobb. Visas som länk när Nya är tom. */
  removedCount: number;
  removedHref: string;
};

const linkClassName =
  "inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline";

/** Tom flik på dashboarden, med en förklaring som passar fliken. */
export function EmptyJobList({
  tab,
  newReason,
  editProfileHref,
  removedCount,
  removedHref,
}: EmptyJobListProps) {
  const isNew = tab === "new";
  const {
    icon: Icon,
    title,
    description,
  } = tab === "new" ? NEW_TEXTS[newReason] : TAB_TEXTS[tab];
  const showEditLink = isNew && newReason === "empty";
  const showRemovedLink = isNew && removedCount > 0;

  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Icon aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {showEditLink || showRemovedLink ? (
        <EmptyContent>
          {showEditLink ? (
            <Link href={editProfileHref} className={linkClassName}>
              Redigera profilen
              <ArrowRightIcon aria-hidden="true" className="size-3.5" />
            </Link>
          ) : null}
          {showRemovedLink ? (
            <p>
              {removedCount} jobb har du tagit bort.{" "}
              <Link href={removedHref} className={linkClassName}>
                Visa borttagna
                <ArrowRightIcon aria-hidden="true" className="size-3.5" />
              </Link>
            </p>
          ) : null}
        </EmptyContent>
      ) : null}
    </Empty>
  );
}

type EmptyText = { icon: LucideIcon; title: string; description: string };

const MOVE_HERE = "Ändra status på ett jobb under Nya så hamnar det här.";

/** Fliken Nya: texten beror på varför den är tom. */
const NEW_TEXTS: Record<NewTabEmptyReason, EmptyText> = {
  "never-synced": {
    icon: DownloadIcon,
    title: "Inga jobb hämtade ännu",
    description: "Tryck på Hämta nya jobb ovan så hämtas jobb till profilen.",
  },
  filtered: {
    icon: FilterIcon,
    title: "Inga nya jobb matchar filtret",
    description: "Ändra filtren eller hämta nya jobb med knappen ovan.",
  },
  empty: {
    icon: InboxIcon,
    title: "Inga nya jobb just nu",
    description:
      "Hämta nya jobb med knappen ovan. Kommer det inget nytt kan du bredda profilen med fler roller, nyckelord eller platser.",
  },
};

const TAB_TEXTS: Record<Exclude<StatusTab, "new">, EmptyText> = {
  interested: {
    icon: StarIcon,
    title: "Inga intressanta jobb ännu",
    description: MOVE_HERE,
  },
  applied: {
    icon: SendIcon,
    title: "Inga sökta jobb ännu",
    description: MOVE_HERE,
  },
  dismissed: {
    icon: CircleSlashIcon,
    title: "Inga jobb markerade som inte aktuella",
    description: MOVE_HERE,
  },
  excluded: {
    icon: FilterXIcon,
    title: "Inga jobb exkluderade av profilens filter",
    description: MOVE_HERE,
  },
  removed: {
    icon: Trash2Icon,
    title: "Inga borttagna jobb",
    description:
      "Jobb du tar bort från listan hamnar här, så att du kan ta tillbaka dem.",
  },
};
