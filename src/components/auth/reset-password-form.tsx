"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircleIcon, CheckCircle2Icon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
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
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";
import { resetPasswordSchema } from "@/lib/validation/account";

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const invalidLink = !token || searchParams.has("error");

  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;

    const formData = new FormData(event.currentTarget);
    const result = resetPasswordSchema.safeParse({
      newPassword: String(formData.get("newPassword") ?? ""),
      confirmPassword: String(formData.get("confirmPassword") ?? ""),
    });

    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Kontrollera formuläret.");
      return;
    }

    setPending(true);
    setError(null);

    let response;
    try {
      response = await authClient.resetPassword({
        newPassword: result.data.newPassword,
        token,
      });
    } catch {
      // Nätverksfel: släpp knappen i stället för att låta den snurra.
      setError("Det gick inte att nå Jobbsamlaren. Försök igen.");
      return;
    } finally {
      setPending(false);
    }

    if (response.error) {
      setError(authErrorMessage(response.error, "reset-password"));
      return;
    }

    setDone(true);
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Välj nytt lösenord</CardTitle>
        <CardDescription>
          Det nya lösenordet gäller direkt, och du loggas ut från alla enheter.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {done ? (
          <div className="flex flex-col gap-4">
            <Alert>
              <CheckCircle2Icon aria-hidden="true" />
              <AlertTitle>Lösenordet är bytt</AlertTitle>
              <AlertDescription>
                Logga in med ditt nya lösenord.
              </AlertDescription>
            </Alert>
            <Link href="/sign-in" className={buttonVariants({ size: "lg" })}>
              Logga in
            </Link>
          </div>
        ) : invalidLink ? (
          <div className="flex flex-col gap-4">
            <Alert variant="destructive">
              <AlertCircleIcon aria-hidden="true" />
              <AlertTitle>Länken fungerar inte</AlertTitle>
              <AlertDescription>
                Länken är ogiltig eller har gått ut. Begär en ny länk.
              </AlertDescription>
            </Alert>
            <Link
              href="/forgot-password"
              className={buttonVariants({ variant: "outline" })}
            >
              Begär en ny länk
            </Link>
          </div>
        ) : (
          <form method="post" onSubmit={handleSubmit}>
            <FieldGroup>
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

              {error ? (
                <Alert variant="destructive">
                  <AlertCircleIcon aria-hidden="true" />
                  <AlertTitle>Det gick inte</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : null}

              <Field>
                <Button type="submit" size="lg" disabled={pending}>
                  {pending ? <Spinner data-icon="inline-start" /> : null}
                  Spara nytt lösenord
                </Button>
              </Field>
            </FieldGroup>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
