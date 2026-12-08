"use client";

import { useActionState } from "react";

import {
  addJobApplicationAction,
  type JobApplicationActionState,
} from "@/app/(app)/applications/actions";
import { FormMessage } from "@/components/applications/form-message";
import { JobApplicationFields } from "@/components/applications/job-application-fields";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

const initialState: JobApplicationActionState = { status: "idle", message: "" };

/** Lägg till ett jobb som sökts utanför appen. */
export function AddJobApplicationForm({ today }: { today: string }) {
  const [state, formAction, pending] = useActionState(
    addJobApplicationAction,
    initialState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <JobApplicationFields
        idPrefix="add-application"
        // React tömmer formuläret efter varje skick. Vid fel fylls det
        // skickade i igen så att man inte behöver skriva om.
        defaultValues={
          state.values ?? {
            title: "",
            company: "",
            appliedAt: today,
            location: "",
            url: "",
            status: "",
            notes: "",
          }
        }
        maxDate={today}
        disabled={pending}
      />
      <FormMessage state={state} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          Lägg till ansökan
        </Button>
      </div>
    </form>
  );
}
