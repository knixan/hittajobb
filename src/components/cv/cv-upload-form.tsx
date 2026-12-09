"use client";

import { useActionState, useRef, useState, type FormEvent } from "react";
import {
  CheckCircle2Icon,
  CircleAlertIcon,
  FileTextIcon,
  SparklesIcon,
  Trash2Icon,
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
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  CV_TOO_LARGE_MESSAGE,
  MAX_CV_SIZE_BYTES,
  MAX_CV_SIZE_MB,
} from "@/lib/validation/cv";

const initialState: CvAnalysisState = {
  status: "idle",
  message: "",
  suggestions: [],
};

export function CvUploadForm() {
  const [state, formAction, pending] = useActionState(
    analyzeCvAction,
    initialState,
  );
  const fileRef = useRef<HTMLInputElement>(null);
  const [cleared, setCleared] = useState(false);
  // En för stor fil stoppas här: Vercel tar inte emot den, och servern
  // hinner då aldrig svara med ett eget meddelande.
  const [sizeError, setSizeError] = useState(false);
  const visibleState: CvAnalysisState = sizeError
    ? { status: "error", message: CV_TOO_LARGE_MESSAGE, suggestions: [] }
    : cleared
      ? initialState
      : state;

  function clearAnalysis() {
    if (fileRef.current) fileRef.current.value = "";
    setSizeError(false);
    setCleared(true);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const file = fileRef.current?.files?.[0];
    if (file && file.size > MAX_CV_SIZE_BYTES) {
      event.preventDefault();
      setSizeError(true);
      return;
    }
    setSizeError(false);
    setCleared(false);
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="max-w-2xl">
        <CardHeader>
          <FileTextIcon
            aria-hidden="true"
            className="size-5 text-muted-foreground"
          />
          <CardTitle>Ladda upp CV</CardTitle>
          <CardDescription>
            PDF eller textfil, max {MAX_CV_SIZE_MB} MB. Filen skickas till
            Gemini för analys och sparas inte.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={formAction} onSubmit={handleSubmit}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="cv-file">CV-fil</FieldLabel>
                <Input
                  id="cv-file"
                  ref={fileRef}
                  type="file"
                  name="cv"
                  accept=".pdf,.txt,application/pdf,text/plain"
                  required
                  disabled={pending}
                  onChange={() => setSizeError(false)}
                />
                <FieldDescription>
                  PDF eller TXT, max {MAX_CV_SIZE_MB} MB.
                </FieldDescription>
              </Field>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={pending}>
                  {pending ? (
                    <Spinner data-icon="inline-start" />
                  ) : (
                    <SparklesIcon data-icon="inline-start" aria-hidden="true" />
                  )}
                  {pending ? "Analyserar…" : "Analysera CV"}
                </Button>
                {visibleState.status !== "idle" ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={clearAnalysis}
                    disabled={pending}
                  >
                    <Trash2Icon data-icon="inline-start" aria-hidden="true" />
                    Rensa analys
                  </Button>
                ) : null}
              </div>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>

      {visibleState.status !== "idle" ? (
        <Alert
          className="max-w-2xl"
          variant={visibleState.status === "error" ? "destructive" : "default"}
        >
          {visibleState.status === "error" ? (
            <CircleAlertIcon aria-hidden="true" />
          ) : (
            <CheckCircle2Icon aria-hidden="true" />
          )}
          <AlertDescription>{visibleState.message}</AlertDescription>
        </Alert>
      ) : null}

      {visibleState.suggestions.length > 0 ? (
        <section className="flex flex-col gap-4" aria-label="Profilförslag">
          <h2 className="text-xl font-semibold">Profilförslag</h2>
          <p className="text-sm text-muted-foreground">
            Granska och godkänn varje förslag för att skapa en sökprofil.
            Redigera gärna innan du sparar.
          </p>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            {visibleState.suggestions.map((suggestion, index) => (
              <CvSuggestionCard key={index} suggestion={suggestion} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
