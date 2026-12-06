"use client";

import { useRef, useState, useTransition } from "react";
import { EraserIcon } from "lucide-react";

import { clearNewMatchesAction } from "@/app/(app)/dashboard/actions";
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
import { Spinner } from "@/components/ui/spinner";

type ClearMatchesButtonProps = {
  searchProfileId: string;
  clearableCount: number;
  /** Dashboardens filter. Bara jobben som syns med dem rensas. */
  filters: Record<
    "q" | "location" | "source" | "workplace",
    string | undefined
  >;
};

export function ClearMatchesButton({
  searchProfileId,
  clearableCount,
  filters,
}: ClearMatchesButtonProps) {
  const filtered = Object.values(filters).some(Boolean);
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();

  if (clearableCount === 0) return null;

  function handleConfirm() {
    startTransition(async () => {
      formRef.current?.requestSubmit();
      setOpen(false);
    });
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
            {clearableCount} nya jobb
            {filtered ? " som matchar filtret" : ""} tas bort från listan och
            visas inte igen. Intressanta, sökta och inte aktuella jobb ligger
            kvar.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <form ref={formRef} action={clearNewMatchesAction}>
            <input
              type="hidden"
              name="searchProfileId"
              value={searchProfileId}
            />
            {Object.entries(filters).map(([name, value]) =>
              value ? (
                <input key={name} type="hidden" name={name} value={value} />
              ) : null,
            )}
            <Button
              type="button"
              variant="destructive"
              disabled={pending}
              onClick={handleConfirm}
            >
              {pending ? <Spinner data-icon="inline-start" /> : null}
              Rensa
            </Button>
          </form>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
