"use client";

import { useState, useTransition } from "react";
import { RefreshCwIcon } from "lucide-react";

import {
  syncAllProfilesAction,
  type AdminActionState,
} from "@/app/(app)/admin/actions";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

const NETWORK_ERROR =
  "Kunde inte nå servern. Kontrollera din internetanslutning.";

/** Kör samma synk som cron: de aktiva profiler som väntat längst. */
export function SyncNowButton() {
  const [result, setResult] = useState<AdminActionState | null>(null);
  const [pending, startTransition] = useTransition();

  function handleClick() {
    setResult(null);
    startTransition(async () => {
      const next = await syncAllProfilesAction().catch(
        (): AdminActionState => ({ status: "error", message: NETWORK_ERROR }),
      );
      setResult(next);
    });
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={handleClick}
      >
        {pending ? (
          <Spinner data-icon="inline-start" />
        ) : (
          <RefreshCwIcon data-icon="inline-start" aria-hidden="true" />
        )}
        {pending ? "Synkar… (upp till 3 min)" : "Starta synk nu"}
      </Button>
      {result ? (
        <p
          role={result.status === "error" ? "alert" : "status"}
          className={cn(
            "max-w-72 text-right text-xs",
            result.status === "error"
              ? "text-destructive"
              : "text-muted-foreground",
          )}
        >
          {result.message}
        </p>
      ) : null}
    </div>
  );
}
