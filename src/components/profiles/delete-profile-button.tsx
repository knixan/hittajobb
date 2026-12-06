"use client";

import { useRef, useState, useTransition } from "react";
import { PauseIcon, Trash2Icon } from "lucide-react";

import {
  deleteSearchProfileAction,
  setSearchProfileActiveAction,
} from "@/app/(app)/profiles/actions";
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

type DeleteProfileButtonProps = {
  profileId: string;
  profileName: string;
  active: boolean;
  jobCount: number;
  savedCount: number;
};

export function DeleteProfileButton({
  profileId,
  profileName,
  active,
  jobCount,
  savedCount,
}: DeleteProfileButtonProps) {
  const [open, setOpen] = useState(false);
  const deleteFormRef = useRef<HTMLFormElement>(null);
  const pauseFormRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();

  function submit(form: HTMLFormElement | null) {
    startTransition(async () => {
      form?.requestSubmit();
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="sm" variant="ghost">
            <Trash2Icon data-icon="inline-start" aria-hidden="true" />
            Ta bort
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ta bort ”{profileName}”?</DialogTitle>
          <DialogDescription>
            {jobCount === 0
              ? "Profilen har inga sparade jobb."
              : `Profilens ${jobCount} jobb försvinner också${
                  savedCount > 0
                    ? `, även ${savedCount} som du markerat som intressanta eller sökta`
                    : ""
                }.`}{" "}
            Det går inte att ångra.
            {active
              ? " Vill du bara sluta hämta nya jobb kan du pausa profilen i stället."
              : ""}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          {active ? (
            <form ref={pauseFormRef} action={setSearchProfileActiveAction}>
              <input type="hidden" name="id" value={profileId} />
              <input type="hidden" name="active" value="false" />
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => submit(pauseFormRef.current)}
              >
                <PauseIcon data-icon="inline-start" aria-hidden="true" />
                Pausa i stället
              </Button>
            </form>
          ) : null}
          <form ref={deleteFormRef} action={deleteSearchProfileAction}>
            <input type="hidden" name="id" value={profileId} />
            <Button
              type="button"
              variant="destructive"
              disabled={pending}
              onClick={() => submit(deleteFormRef.current)}
            >
              {pending ? <Spinner data-icon="inline-start" /> : null}
              Ta bort profilen
            </Button>
          </form>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
