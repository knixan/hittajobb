import { StarIcon } from "lucide-react";

import { toggleStarAction } from "@/app/(app)/dashboard/actions";
import { Button } from "@/components/ui/button";

type StarButtonProps = {
  jobId: string;
  searchProfileId: string;
  starred: boolean;
};

export function StarButton({
  jobId,
  searchProfileId,
  starred,
}: StarButtonProps) {
  return (
    <form action={toggleStarAction}>
      <input type="hidden" name="jobId" value={jobId} />
      <input type="hidden" name="searchProfileId" value={searchProfileId} />
      <input type="hidden" name="starred" value={starred ? "false" : "true"} />
      <Button
        type="submit"
        size="icon-sm"
        variant="ghost"
        aria-label={starred ? "Ta bort stjärnmärkning" : "Stjärnmärk"}
      >
        <StarIcon
          aria-hidden="true"
          className={starred ? "fill-yellow-400 text-yellow-400" : ""}
        />
      </Button>
    </form>
  );
}
