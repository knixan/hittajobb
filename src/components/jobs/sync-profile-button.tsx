"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CircleCheckIcon,
  RefreshCwIcon,
} from "lucide-react";

import {
  syncSearchProfileAction,
  type SyncProfileActionState,
} from "@/app/(app)/profiles/actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

const initialState: SyncProfileActionState = {
  status: "idle",
  message: "",
};

type SyncProfileButtonProps = {
  profileId: string;
  lastSyncedAt: string | null;
  /** Visa länken "Visa jobben" efter hämtningen (på sökprofilsidan). */
  showJobsLink?: boolean;
};

export function SyncProfileButton({
  profileId,
  lastSyncedAt,
  showJobsLink = false,
}: SyncProfileButtonProps) {
  const [state, action, pending] = useActionState(
    syncSearchProfileAction,
    initialState,
  );
  const StatusIcon =
    state.status === "success" ? CircleCheckIcon : AlertCircleIcon;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <form action={action}>
          <input type="hidden" name="id" value={profileId} />
          <Button type="submit" size="sm" variant="outline" disabled={pending}>
            {pending ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
            )}
            {pending ? "Hämtar jobb…" : "Hämta nya jobb"}
          </Button>
        </form>
        <p className="text-xs text-muted-foreground">
          {lastSyncedAt
            ? `Senast hämtad ${lastSyncedAt}`
            : "Inga jobb hämtade ännu"}
        </p>
      </div>

      {state.status !== "idle" ? (
        <Alert variant={state.status === "error" ? "destructive" : "default"}>
          <StatusIcon aria-hidden="true" />
          <AlertTitle>
            {state.status === "success"
              ? "Hämtningen är klar"
              : state.status === "warning"
                ? "Vissa källor kunde inte nås"
                : state.status === "throttled"
                  ? "Jobben hämtades nyss"
                  : "Hämtningen misslyckades"}
          </AlertTitle>
          <AlertDescription>
            {state.message}
            {showJobsLink && state.status !== "error" ? (
              <Link
                href={`/dashboard?profile=${profileId}`}
                className={buttonVariants({
                  size: "sm",
                  variant: "link",
                  className: "h-auto px-0",
                })}
              >
                Visa jobben
                <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
              </Link>
            ) : null}
          </AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}
