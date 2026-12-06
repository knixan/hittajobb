"use client";

import { useActionState } from "react";
import { CheckCircle2Icon, CircleAlertIcon } from "lucide-react";

import {
  addJobSiteLinkAction,
  type JobSiteLinkActionState,
} from "@/app/(app)/job-sites/actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

const initialState: JobSiteLinkActionState = { status: "idle", message: "" };

export function JobSiteLinkForm() {
  const [state, formAction, pending] = useActionState(
    addJobSiteLinkAction,
    initialState,
  );

  return (
    <form action={formAction}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="job-site-name">Namn</FieldLabel>
          <Input
            id="job-site-name"
            name="name"
            // React tömmer formuläret efter varje skick. Vid fel fylls det
            // skickade i igen så att man inte behöver skriva om.
            defaultValue={state.values?.name ?? ""}
            placeholder="T.ex. Indeed fullstack junior"
            maxLength={60}
            required
            disabled={pending}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="job-site-url">Länk</FieldLabel>
          <Input
            id="job-site-url"
            name="url"
            type="url"
            inputMode="url"
            defaultValue={state.values?.url ?? ""}
            placeholder="https://se.indeed.com/jobs?q=…"
            maxLength={2000}
            required
            disabled={pending}
            aria-describedby="job-site-url-description"
          />
          <FieldDescription id="job-site-url-description">
            Gör en sökning på sidan och kopiera adressen från webbläsaren, så
            kommer du direkt till samma sökning nästa gång.
          </FieldDescription>
        </Field>

        {state.status !== "idle" ? (
          <Alert variant={state.status === "error" ? "destructive" : "default"}>
            {state.status === "success" ? (
              <CheckCircle2Icon aria-hidden="true" />
            ) : (
              <CircleAlertIcon aria-hidden="true" />
            )}
            <AlertTitle>
              {state.status === "success" ? "Sparat" : "Det gick inte"}
            </AlertTitle>
            <AlertDescription>{state.message}</AlertDescription>
          </Alert>
        ) : null}

        <Field orientation="horizontal">
          <Button type="submit" disabled={pending}>
            {pending ? <Spinner data-icon="inline-start" /> : null}
            Lägg till länk
          </Button>
        </Field>
      </FieldGroup>
    </form>
  );
}
