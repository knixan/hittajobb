"use client";

import { useActionState, useRef } from "react";
import {
  CheckCircle2Icon,
  CircleAlertIcon,
  FileTextIcon,
  SparklesIcon,
  UploadIcon,
} from "lucide-react";

import { analyzeCvAction, type CvAnalysisState } from "@/app/(app)/cv/actions";
import { CvSuggestionCard } from "@/components/cv/cv-suggestion-card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";

export function CvUploadForm() {
  const initialState: CvAnalysisState = {
    status: "idle",
    message: "",
    suggestions: [],
  };
  const [state, formAction, pending] = useActionState(
    analyzeCvAction,
    initialState,
  );
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <FileTextIcon
            aria-hidden="true"
            className="size-5 text-muted-foreground"
          />
          <CardTitle>Ladda upp CV</CardTitle>
          <CardDescription>
            PDF eller textfil, max 5 MB. Filen skickas till Gemini för analys
            och sparas inte.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="flex flex-col gap-4">
            <label className="flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 border-dashed p-8 transition-colors hover:border-primary hover:bg-muted/50">
              <UploadIcon className="size-8 text-muted-foreground" />
              <span className="text-sm font-medium">
                Klicka för att välja fil
              </span>
              <span className="text-xs text-muted-foreground">
                PDF eller TXT, max 5 MB
              </span>
              <input
                ref={fileRef}
                type="file"
                name="cv"
                accept=".pdf,.txt,application/pdf,text/plain"
                className="sr-only"
                required
                disabled={pending}
              />
            </label>
            <Button type="submit" disabled={pending}>
              {pending ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <SparklesIcon data-icon="inline-start" aria-hidden="true" />
              )}
              {pending ? "Analyserar…" : "Analysera CV"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {state.status !== "idle" ? (
        <Alert variant={state.status === "error" ? "destructive" : "default"}>
          {state.status === "error" ? (
            <CircleAlertIcon aria-hidden="true" />
          ) : (
            <CheckCircle2Icon aria-hidden="true" />
          )}
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      ) : null}

      {state.suggestions.length > 0 ? (
        <section className="flex flex-col gap-4" aria-label="Profilförslag">
          <h2 className="text-xl font-semibold">Profilförslag</h2>
          <p className="text-sm text-muted-foreground">
            Granska och godkänn varje förslag för att skapa en sökprofil.
            Redigera gärna innan du sparar.
          </p>
          {state.suggestions.map((suggestion, index) => (
            <CvSuggestionCard key={index} suggestion={suggestion} />
          ))}
        </section>
      ) : null}
    </div>
  );
}
