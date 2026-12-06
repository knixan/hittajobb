"use client";

import { useFormStatus } from "react-dom";
import { Undo2Icon } from "lucide-react";

import { restoreMatchAction } from "@/app/(app)/dashboard/actions";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

type RestoreMatchButtonProps = {
  jobId: string;
  searchProfileId: string;
  jobTitle: string;
};

/** Tar tillbaka ett borttaget jobb till listan (fliken Borttagna). */
export function RestoreMatchButton({
  jobId,
  searchProfileId,
  jobTitle,
}: RestoreMatchButtonProps) {
  return (
    <form action={restoreMatchAction}>
      <input type="hidden" name="jobId" value={jobId} />
      <input type="hidden" name="searchProfileId" value={searchProfileId} />
      <SubmitButton jobTitle={jobTitle} />
    </form>
  );
}

function SubmitButton({ jobTitle }: { jobTitle: string }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      size="sm"
      variant="outline"
      disabled={pending}
      aria-label={`Ta tillbaka ${jobTitle}`}
    >
      {pending ? (
        <Spinner data-icon="inline-start" />
      ) : (
        <Undo2Icon data-icon="inline-start" aria-hidden="true" />
      )}
      Ta tillbaka
    </Button>
  );
}
