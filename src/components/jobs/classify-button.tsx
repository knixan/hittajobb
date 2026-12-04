"use client";

import { useState, useTransition } from "react";
import { SparklesIcon } from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

type ClassifyButtonProps = { jobId: string; searchProfileId: string };

export function ClassifyButton({
  jobId,
  searchProfileId,
}: ClassifyButtonProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function classify() {
    setError(null);
    const response = await fetch("/api/ai/classify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId, searchProfileId }),
    });
    const body = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(body.error ?? "Jobbet kunde inte analyseras.");
      return;
    }
    startTransition(() => router.refresh());
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={classify}
      >
        {pending ? (
          <Spinner data-icon="inline-start" />
        ) : (
          <SparklesIcon data-icon="inline-start" aria-hidden="true" />
        )}
        AI-ranka
      </Button>
      {error ? (
        <p className="max-w-56 text-xs text-destructive">{error}</p>
      ) : null}
    </div>
  );
}
