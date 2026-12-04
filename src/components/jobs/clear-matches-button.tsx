"use client";

import { useRef, useState } from "react";
import { EraserIcon } from "lucide-react";

import { clearUnstarredMatchesAction } from "@/app/(app)/dashboard/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type ClearMatchesButtonProps = {
  searchProfileId: string;
  unstarredCount: number;
  starredCount: number;
};

export function ClearMatchesButton({
  searchProfileId,
  unstarredCount,
  starredCount,
}: ClearMatchesButtonProps) {
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  if (unstarredCount === 0) return null;

  function handleConfirm() {
    formRef.current?.requestSubmit();
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="sm" variant="outline">
            <EraserIcon data-icon="inline-start" aria-hidden="true" />
            Rensa listan
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rensa jobblistan?</DialogTitle>
          <DialogDescription>
            {unstarredCount} jobb tas bort.
            {starredCount > 0
              ? ` ${starredCount} stjärnmärkta jobb behålls.`
              : ""}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <form ref={formRef} action={clearUnstarredMatchesAction}>
            <input
              type="hidden"
              name="searchProfileId"
              value={searchProfileId}
            />
            <Button type="button" variant="destructive" onClick={handleConfirm}>
              Rensa
            </Button>
          </form>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
