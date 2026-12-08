"use client";

import { useState, useTransition } from "react";
import { Trash2Icon } from "lucide-react";

import { deleteJobApplicationAction } from "@/app/(app)/applications/actions";
import type { JobApplicationItem } from "@/components/applications/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";

export function DeleteJobApplicationButton({
  application,
}: {
  application: Pick<JobApplicationItem, "id" | "title" | "fromApp">;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function confirm() {
    const formData = new FormData();
    formData.set("id", application.id);
    startTransition(async () => {
      await deleteJobApplicationAction(formData);
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Ta bort ${application.title}`}
            title="Ta bort"
          >
            <Trash2Icon aria-hidden="true" />
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ta bort ansökan?</DialogTitle>
          <DialogDescription>
            {application.title} tas bort från Sökta jobb, med datum och
            anteckning.
            {application.fromApp
              ? " Står jobbet som Sökt på Jobb-sidan ändras det till Intressant."
              : ""}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline">Avbryt</Button>} />
          <Button variant="destructive" disabled={pending} onClick={confirm}>
            {pending ? <Spinner data-icon="inline-start" /> : null}
            Ta bort
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
