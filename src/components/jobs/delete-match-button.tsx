"use client";

import { useRef } from "react";
import { Trash2Icon } from "lucide-react";

import { deleteMatchAction } from "@/app/(app)/dashboard/actions";
import { Button } from "@/components/ui/button";

type DeleteMatchButtonProps = {
  jobId: string;
  searchProfileId: string;
};

export function DeleteMatchButton({
  jobId,
  searchProfileId,
}: DeleteMatchButtonProps) {
  const formRef = useRef<HTMLFormElement>(null);

  function handleClick() {
    if (!confirm("Vill du ta bort det här jobbet från listan?")) return;
    formRef.current?.requestSubmit();
  }

  return (
    <form ref={formRef} action={deleteMatchAction}>
      <input type="hidden" name="jobId" value={jobId} />
      <input type="hidden" name="searchProfileId" value={searchProfileId} />
      <Button
        type="button"
        size="sm"
        variant="ghost"
        onClick={handleClick}
        aria-label="Ta bort jobb"
      >
        <Trash2Icon data-icon="inline-start" aria-hidden="true" />
        Ta bort
      </Button>
    </form>
  );
}
