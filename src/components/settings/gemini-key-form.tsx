"use client";

import { useActionState } from "react";
import {
  CheckCircle2Icon,
  ExternalLinkIcon,
  KeyRoundIcon,
  ShieldCheckIcon,
} from "lucide-react";

import {
  deleteGeminiKeyAction,
  saveGeminiKeyAction,
  type GeminiKeyActionState,
} from "@/app/(app)/settings/actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { PasswordInput } from "@/components/auth/password-input";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";

/** Där man skapar en Gemini-nyckel. */
const GOOGLE_AI_STUDIO_KEYS_URL = "https://aistudio.google.com/api-keys";

type GeminiKeyFormProps = {
  configured: boolean;
  lastFour: string | null;
  validatedAt: string | null;
};

export function GeminiKeyForm({
  configured,
  lastFour,
  validatedAt,
}: GeminiKeyFormProps) {
  const initialState: GeminiKeyActionState = {
    status: "idle",
    message: "",
  };
  const [state, formAction, pending] = useActionState(
    saveGeminiKeyAction,
    initialState,
  );

  return (
    <Card>
      <CardHeader>
        <KeyRoundIcon
          aria-hidden="true"
          className="size-5 text-muted-foreground"
        />
        <CardTitle>Gemini API-nyckel</CardTitle>
        <CardDescription>
          Din egen nyckel används för klassificering och ranking. Kostnad och
          kvot ligger på ditt Google-projekt.
        </CardDescription>
        <CardAction>
          <Badge variant={configured ? "secondary" : "outline"}>
            {configured ? `Konfigurerad ····${lastFour}` : "Saknas"}
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent>
        <form action={formAction}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="apiKey">
                {configured ? "Ersätt API-nyckel" : "API-nyckel"}
              </FieldLabel>
              <PasswordInput
                id="apiKey"
                name="apiKey"
                autoComplete="off"
                placeholder="Klistra in din Gemini API-nyckel"
                showLabel="Visa nyckel"
                hideLabel="Dölj nyckel"
                required
                disabled={pending}
              />
              <FieldDescription>
                Har du ingen nyckel?{" "}
                <a
                  href={GOOGLE_AI_STUDIO_KEYS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-primary underline underline-offset-4"
                >
                  Skapa en i Google AI Studio
                  <ExternalLinkIcon aria-hidden="true" className="size-3.5" />
                  <span className="sr-only">(öppnas i en ny flik)</span>
                </a>
                . Nyckeln verifieras server-side, krypteras och visas aldrig
                igen.
              </FieldDescription>
            </Field>

            {state.status !== "idle" ? (
              <Alert
                variant={state.status === "error" ? "destructive" : "default"}
              >
                {state.status === "success" ? (
                  <CheckCircle2Icon aria-hidden="true" />
                ) : (
                  <ShieldCheckIcon aria-hidden="true" />
                )}
                <AlertTitle>
                  {state.status === "success" ? "Klart" : "Det gick inte"}
                </AlertTitle>
                <AlertDescription>{state.message}</AlertDescription>
              </Alert>
            ) : null}

            <Field orientation="horizontal">
              <Button type="submit" disabled={pending}>
                {pending ? <Spinner data-icon="inline-start" /> : null}
                {configured ? "Verifiera och ersätt" : "Verifiera och spara"}
              </Button>
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
      <CardFooter className="justify-between gap-4">
        <p className="text-xs text-muted-foreground">
          {validatedAt
            ? `Senast verifierad ${validatedAt}`
            : "Inte verifierad ännu"}
        </p>
        {configured ? (
          <Dialog>
            <DialogTrigger
              render={
                <Button type="button" size="sm" variant="destructive">
                  Ta bort nyckeln
                </Button>
              }
            />
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Ta bort Gemini-nyckeln?</DialogTitle>
                <DialogDescription>
                  AI-rankning, CV-analys och personliga brev slutar fungera
                  tills du sparar en ny nyckel.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose
                  render={<Button type="button" variant="outline" />}
                >
                  Avbryt
                </DialogClose>
                <form action={deleteGeminiKeyAction}>
                  <Button type="submit" variant="destructive">
                    Ta bort nyckeln
                  </Button>
                </form>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ) : null}
      </CardFooter>
    </Card>
  );
}
