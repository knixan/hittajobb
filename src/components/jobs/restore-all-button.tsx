"use client";

import { useFormStatus } from "react-dom";
import { Undo2Icon } from "lucide-react";

import { restoreAllMatchesAction } from "@/app/(app)/dashboard/actions";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

type RestoreAllButtonProps = {
  searchProfileId: string;
  /** Dashboardens filter. Bara jobben som syns med dem tas tillbaka. */
  filters: Record<
    "q" | "location" | "source" | "workplace",
    string | undefined
  >;
};

/** Tar tillbaka alla borttagna jobb som syns (fliken Borttagna). */
export function RestoreAllButton({
  searchProfileId,
  filters,
}: RestoreAllButtonProps) {
  return (
    <form action={restoreAllMatchesAction}>
      <input type="hidden" name="searchProfileId" value={searchProfileId} />
      {Object.entries(filters).map(([name, value]) =>
        value ? (
          <input key={name} type="hidden" name={name} value={value} />
        ) : null,
      )}
      <SubmitButton />
    </form>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" variant="outline" disabled={pending}>
      {pending ? (
        <Spinner data-icon="inline-start" />
      ) : (
        <Undo2Icon data-icon="inline-start" aria-hidden="true" />
      )}
      Ta tillbaka alla
    </Button>
  );
}
