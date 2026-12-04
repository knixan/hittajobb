"use client";

import { useState, useTransition } from "react";
import { CopyIcon, PenLineIcon } from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";

type CoverLetterButtonProps = {
  jobId: string;
  searchProfileId: string;
  jobTitle: string;
};

export function CoverLetterButton({
  jobId,
  searchProfileId,
  jobTitle,
}: CoverLetterButtonProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [coverLetter, setCoverLetter] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  async function generate() {
    setError(null);
    setCoverLetter(null);
    setDialogOpen(true);

    try {
      const response = await fetch("/api/ai/cover-letter", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jobId, searchProfileId }),
      });
      const body = (await response.json()) as {
        error?: string;
        result?: { coverLetter: string };
      };

      if (!response.ok) {
        setError(body.error ?? "Personligt brev kunde inte genereras.");
        return;
      }

      setCoverLetter(body.result?.coverLetter ?? null);
      startTransition(() => router.refresh());
    } catch {
      setError("Kunde inte nå servern. Kontrollera din internetanslutning.");
    }
  }

  async function copyToClipboard() {
    if (!coverLetter) return;
    await navigator.clipboard.writeText(coverLetter);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={generate}
      >
        {pending ? (
          <Spinner data-icon="inline-start" />
        ) : (
          <PenLineIcon data-icon="inline-start" aria-hidden="true" />
        )}
        Personligt brev
      </Button>
      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) {
            setError(null);
            setCoverLetter(null);
            setCopied(false);
          }
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Personligt brev</DialogTitle>
            <DialogDescription>{jobTitle}</DialogDescription>
          </DialogHeader>
          {error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : coverLetter ? (
            <div className="max-h-96 overflow-y-auto whitespace-pre-wrap text-sm">
              {coverLetter}
            </div>
          ) : (
            <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
              <Spinner />
              Genererar personligt brev…
            </div>
          )}
          {coverLetter ? (
            <DialogFooter>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={copyToClipboard}
              >
                <CopyIcon data-icon="inline-start" aria-hidden="true" />
                {copied ? "Kopierat!" : "Kopiera"}
              </Button>
            </DialogFooter>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
