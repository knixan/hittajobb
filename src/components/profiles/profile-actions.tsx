import Link from "next/link";
import { PauseIcon, PencilIcon, PlayIcon } from "lucide-react";

import { setSearchProfileActiveAction } from "@/app/(app)/profiles/actions";
import { SyncProfileButton } from "@/components/jobs/sync-profile-button";
import { DeleteProfileButton } from "@/components/profiles/delete-profile-button";
import { Button, buttonVariants } from "@/components/ui/button";

type ProfileActionsProps = {
  profileId: string;
  profileName: string;
  active: boolean;
  lastSyncedAt: string | null;
  jobCount: number;
  savedCount: number;
};

export function ProfileActions({
  profileId,
  profileName,
  active,
  lastSyncedAt,
  jobCount,
  savedCount,
}: ProfileActionsProps) {
  return (
    <div className="flex w-full flex-col gap-3">
      <SyncProfileButton
        profileId={profileId}
        lastSyncedAt={lastSyncedAt}
        showJobsLink
      />
      <div className="flex flex-wrap items-center gap-1 border-t pt-3">
        <Link
          href={`/profiles/${profileId}`}
          className={buttonVariants({ size: "sm", variant: "ghost" })}
        >
          <PencilIcon data-icon="inline-start" aria-hidden="true" />
          Redigera
        </Link>
        <form action={setSearchProfileActiveAction}>
          <input type="hidden" name="id" value={profileId} />
          <input
            type="hidden"
            name="active"
            value={active ? "false" : "true"}
          />
          <Button type="submit" size="sm" variant="ghost">
            {active ? (
              <PauseIcon data-icon="inline-start" aria-hidden="true" />
            ) : (
              <PlayIcon data-icon="inline-start" aria-hidden="true" />
            )}
            {active ? "Pausa" : "Aktivera"}
          </Button>
        </form>
        <DeleteProfileButton
          profileId={profileId}
          profileName={profileName}
          active={active}
          jobCount={jobCount}
          savedCount={savedCount}
        />
      </div>
    </div>
  );
}
