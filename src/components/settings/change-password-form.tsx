"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useTransition,
  type FormEvent,
} from "react";
import {
  CheckCircle2Icon,
  LockKeyholeIcon,
  ShieldAlertIcon,
} from "lucide-react";

import {
  changePasswordAction,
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
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

const initialState: AccountActionState = { status: "idle", message: "" };

export function ChangePasswordForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, actionPending] = useActionState(
    changePasswordAction,
    initialState,
  );
  const [transitionPending, startTransition] = useTransition();
  const pending = actionPending || transitionPending;

  // onSubmit i stället för action={...}: React tömmer annars fälten efter
  // varje skickning, även när bytet misslyckas.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  // Töm fälten bara när bytet lyckats, så ett felskrivet lösenord kan rättas.
  useEffect(() => {
    if (state.status === "success") {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <Card>
      <CardHeader>
        <LockKeyholeIcon
          aria-hidden="true"
          className="size-5 text-muted-foreground"
        />
        <CardTitle>Byt lösenord</CardTitle>
        <CardDescription>
          När du byter lösenord loggas du ut från dina andra enheter.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form ref={formRef} method="post" onSubmit={handleSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="currentPassword">
                Nuvarande lösenord
              </FieldLabel>
              <Input
                id="currentPassword"
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                required
                disabled={pending}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="newPassword">Nytt lösenord</FieldLabel>
              <Input
                id="newPassword"
                name="newPassword"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                disabled={pending}
              />
              <FieldDescription>Minst 8 tecken.</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="confirmPassword">
                Bekräfta nytt lösenord
              </FieldLabel>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                disabled={pending}
              />
            </Field>

            {state.status !== "idle" ? (
              <Alert
                variant={state.status === "error" ? "destructive" : "default"}
              >
                {state.status === "error" ? (
                  <ShieldAlertIcon aria-hidden="true" />
                ) : (
                  <CheckCircle2Icon aria-hidden="true" />
                )}
                <AlertTitle>
                  {state.status === "error" ? "Det gick inte" : "Klart"}
                </AlertTitle>
                <AlertDescription>{state.message}</AlertDescription>
              </Alert>
            ) : null}

            <Field orientation="horizontal">
              <Button type="submit" disabled={pending}>
                {pending ? <Spinner data-icon="inline-start" /> : null}
                Byt lösenord
              </Button>
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
