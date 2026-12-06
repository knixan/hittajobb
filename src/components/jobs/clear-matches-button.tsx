"use client";

import { useRef, useState, useTransition } from "react";
import { EraserIcon, Undo2Icon } from "lucide-react";

import {
  clearNewMatchesAction,
  undoClearMatchesAction,
} from "@/app/(app)/dashboard/actions";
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

type Cleared = { count: number; hiddenAt: string };

const NETWORK_ERROR =
  "Kunde inte nå servern. Kontrollera din internetanslutning.";

export function ClearMatchesButton({
  searchProfileId,
  clearableCount,
  filters,
}: ClearMatchesButtonProps) {
  const filtered = Object.values(filters).some(Boolean);
  const [open, setOpen] = useState(false);
  const [cleared, setCleared] = useState<Cleared | null>(null);
  const [error, setError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const [undoing, startUndo] = useTransition();

  if (clearableCount === 0 && !cleared && !error) return null;

  function handleConfirm() {
    const form = formRef.current;
    if (!form) return;
    const formData = new FormData(form);
    startTransition(async () => {
      const result = await clearNewMatchesAction(formData).catch(
        () => ({ status: "error", message: NETWORK_ERROR }) as const,
      );
      setOpen(false);
      if (result.status === "success") {
        setError(null);
        setCleared(
          result.count > 0
            ? { count: result.count, hiddenAt: result.hiddenAt }
            : null,
        );
      } else {
        setError(result.message);
      }
    });
  }

  function handleUndo() {
    if (!cleared) return;
    const formData = new FormData();
    formData.set("searchProfileId", searchProfileId);
    formData.set("hiddenAt", cleared.hiddenAt);
    startUndo(async () => {
      const result = await undoClearMatchesAction(formData).catch(
        () => ({ status: "error", message: NETWORK_ERROR }) as const,
      );
      if (result.status === "success") {
        setError(null);
        setCleared(null);
      } else {
        setError(result.message);
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      {cleared ? (
        <p role="status" className="flex items-center gap-2 text-sm">
          {cleared.count} jobb togs bort från listan.
          <Button
            type="button"
            size="sm"
            variant="link"
            className="h-auto px-0"
            disabled={undoing}
            onClick={handleUndo}
          >
            {undoing ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <Undo2Icon data-icon="inline-start" aria-hidden="true" />
            )}
            Ångra
          </Button>
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {clearableCount > 0 ? (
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
                {filtered ? " som matchar filtret" : ""} tas bort från listan
                och visas inte när nya jobb hämtas. Du hittar dem under
                Borttagna om du vill ta tillbaka dem. Intressanta, sökta och
                inte aktuella jobb ligger kvar.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <form ref={formRef}>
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
      ) : null}
    </div>
  );
}
