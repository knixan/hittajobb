"use client";

import { useActionState } from "react";
import {
  AlertCircleIcon,
  CircleCheckIcon,
  RefreshCwIcon,
  Trash2Icon,
} from "lucide-react";

import {
  deleteSearchProfileAction,
  syncSearchProfileAction,
  type SyncProfileActionState,
} from "@/app/(app)/profiles/actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

const initialState: SyncProfileActionState = {
  status: "idle",
  message: "",
};

export function ProfileActions({ profileId }: { profileId: string }) {
  const [state, action, pending] = useActionState(
    syncSearchProfileAction,
    initialState,
  );
  const failed = state.status === "error";
  const StatusIcon =
    state.status === "success" ? CircleCheckIcon : AlertCircleIcon;

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex justify-between gap-3">
        <form action={action}>
          <input type="hidden" name="id" value={profileId} />
          <Button type="submit" size="sm" variant="outline" disabled={pending}>
            {pending ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
            )}
            {pending ? "Hämtar jobb…" : "Hämta jobb"}
          </Button>
        </form>
        <form action={deleteSearchProfileAction}>
          <input type="hidden" name="id" value={profileId} />
          <Button type="submit" size="sm" variant="destructive">
            <Trash2Icon data-icon="inline-start" aria-hidden="true" />
            Ta bort
          </Button>
        </form>
      </div>

      {state.status !== "idle" ? (
        <Alert variant={failed ? "destructive" : "default"}>
          <StatusIcon aria-hidden="true" />
          <AlertTitle>
            {state.status === "success"
              ? "Hämtningen är klar"
              : state.status === "warning"
                ? "Vissa källor kunde inte nås"
                : "Hämtningen misslyckades"}
          </AlertTitle>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}
