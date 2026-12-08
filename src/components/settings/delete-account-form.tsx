"use client";

import { useActionState, useTransition, type FormEvent } from "react";
import { MailCheckIcon, ShieldAlertIcon, Trash2Icon } from "lucide-react";

import {
  deleteAccountAction,
  type AccountActionState,
} from "@/app/(app)/settings/actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

const initialState: AccountActionState = { status: "idle", message: "" };

export function DeleteAccountForm() {
  const [state, formAction, actionPending] = useActionState(
    deleteAccountAction,
    initialState,
  );
  const [transitionPending, startTransition] = useTransition();
  const pending = actionPending || transitionPending;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <Card className="border-destructive/30">
      <CardHeader>
        <Trash2Icon aria-hidden="true" className="size-5 text-destructive" />
        <CardTitle>Radera konto</CardTitle>
        <CardDescription>
          Kontot och all data tas bort permanent: sökprofiler, Om mig,
          jobbmatchningar, jobbsidor, AI-anrop och Gemini-nyckel. Det går inte
          att ångra. Vill du spara något? Ladda ner dina data först.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {state.status === "email-sent" ? (
          <Alert>
            <MailCheckIcon aria-hidden="true" />
            <AlertTitle>Kolla din e-post</AlertTitle>
            <AlertDescription>{state.message}</AlertDescription>
          </Alert>
        ) : null}

        <Dialog>
          <DialogTrigger
            render={
              <Button variant="destructive" className="self-start">
                <Trash2Icon data-icon="inline-start" aria-hidden="true" />
                Radera mitt konto
              </Button>
            }
          />
          <DialogContent>
            <form
              method="post"
              onSubmit={handleSubmit}
              className="flex flex-col gap-4"
            >
              <DialogHeader>
                <DialogTitle>Radera kontot permanent?</DialogTitle>
                <DialogDescription>
                  All din data tas bort och kan inte återställas. Ange ditt
                  lösenord för att bekräfta.
                </DialogDescription>
              </DialogHeader>

              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="deleteAccountPassword">
                    Lösenord
                  </FieldLabel>
                  <Input
                    id="deleteAccountPassword"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    maxLength={128}
                    required
                    disabled={pending}
                  />
                </Field>

                {state.status === "error" ? (
                  <Alert variant="destructive">
                    <ShieldAlertIcon aria-hidden="true" />
                    <AlertTitle>Det gick inte</AlertTitle>
                    <AlertDescription>{state.message}</AlertDescription>
                  </Alert>
                ) : null}
                {state.status === "email-sent" ? (
                  <Alert>
                    <MailCheckIcon aria-hidden="true" />
                    <AlertTitle>Kolla din e-post</AlertTitle>
                    <AlertDescription>{state.message}</AlertDescription>
                  </Alert>
                ) : null}
              </FieldGroup>

              <DialogFooter>
                <DialogClose
                  render={
                    <Button type="button" variant="outline">
                      Avbryt
                    </Button>
                  }
                />
                <Button type="submit" variant="destructive" disabled={pending}>
                  {pending ? <Spinner data-icon="inline-start" /> : null}
                  Radera kontot permanent
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
