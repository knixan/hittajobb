import { CheckCircle2Icon, CircleAlertIcon } from "lucide-react";

import type { JobApplicationActionState } from "@/app/(app)/applications/actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

/** Svaret efter att formuläret skickats. Inget visas innan. */
export function FormMessage({ state }: { state: JobApplicationActionState }) {
  if (state.status === "idle") return null;

  return (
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
  );
}
