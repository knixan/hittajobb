"use client";

import { useActionState, useState } from "react";
import { PencilIcon } from "lucide-react";

import {
  updateJobApplicationAction,
  type JobApplicationActionState,
} from "@/app/(app)/applications/actions";
import { FormMessage } from "@/components/applications/form-message";
import { JobApplicationFields } from "@/components/applications/job-application-fields";
import type { JobApplicationItem } from "@/components/applications/types";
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
import { toDateInputValue } from "@/lib/validation/job-application";

const initialState: JobApplicationActionState = { status: "idle", message: "" };

type EditJobApplicationDialogProps = {
  application: JobApplicationItem;
  today: string;
};

export function EditJobApplicationDialog({
  application,
  today,
}: EditJobApplicationDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Redigera ${application.title}`}
            title="Redigera"
          >
            <PencilIcon aria-hidden="true" />
          </Button>
        }
      />
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Redigera ansökan</DialogTitle>
          <DialogDescription>
            {application.title}, {application.company}
          </DialogDescription>
        </DialogHeader>
        {/* Monteras om varje gång dialogen öppnas, så att ett gammalt
            felmeddelande inte ligger kvar. */}
        {open ? (
          <EditForm
            application={application}
            today={today}
            onSaved={() => setOpen(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function EditForm({
  application,
  today,
  onSaved,
}: EditJobApplicationDialogProps & { onSaved: () => void }) {
  const [state, formAction, pending] = useActionState(
    async (previous: JobApplicationActionState, formData: FormData) => {
      const next = await updateJobApplicationAction(previous, formData);
      if (next.status === "success") onSaved();
      return next;
    },
    initialState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <input type="hidden" name="id" value={application.id} />
      <JobApplicationFields
        idPrefix={`edit-${application.id}`}
        defaultValues={
          state.values ?? {
            title: application.title,
            company: application.company,
            appliedAt: toDateInputValue(application.appliedAt),
            location: application.location ?? "",
            url: application.url ?? "",
            status: application.status ?? "",
            notes: application.notes ?? "",
          }
        }
        maxDate={today}
        disabled={pending}
      />
      {state.status === "error" ? <FormMessage state={state} /> : null}
      <DialogFooter>
        <Button type="submit" disabled={pending}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          Spara
        </Button>
      </DialogFooter>
    </form>
  );
}
