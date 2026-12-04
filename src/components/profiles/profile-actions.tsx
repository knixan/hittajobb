import { Trash2Icon } from "lucide-react";

import { deleteSearchProfileAction } from "@/app/(app)/profiles/actions";
import { SyncProfileButton } from "@/components/jobs/sync-profile-button";
import { Button } from "@/components/ui/button";

export function ProfileActions({
  profileId,
  lastSyncedAt,
}: {
  profileId: string;
  lastSyncedAt: string | null;
}) {
  return (
    <div className="flex w-full flex-wrap items-start justify-between gap-3">
      <SyncProfileButton
        profileId={profileId}
        lastSyncedAt={lastSyncedAt}
        showJobsLink
      />
      <form action={deleteSearchProfileAction}>
        <input type="hidden" name="id" value={profileId} />
        <Button type="submit" size="sm" variant="destructive">
          <Trash2Icon data-icon="inline-start" aria-hidden="true" />
          Ta bort
        </Button>
      </form>
    </div>
  );
}
