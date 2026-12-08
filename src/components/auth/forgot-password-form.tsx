"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AlertCircleIcon, MailCheckIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth-client";
import { forgotPasswordSchema } from "@/lib/validation/account";

export function ForgotPasswordForm() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const result = forgotPasswordSchema.safeParse({
      email: String(formData.get("email") ?? ""),
    });

    if (!result.success) {
      setError(
        result.error.issues[0]?.message ?? "Kontrollera e-postadressen.",
      );
      return;
    }

    setPending(true);
    setError(null);

    let response;
    try {
      response = await authClient.requestPasswordReset({
        email: result.data.email,
        redirectTo: "/reset-password",
      });
    } catch {
      // Nätverksfel: släpp knappen i stället för att låta den snurra.
      setError("Det gick inte att nå Jobbsamlaren. Försök igen.");
      return;
    } finally {
      setPending(false);
    }

    // Bara för många försök visas som fel. Annars samma svar oavsett om
    // kontot finns, så att formuläret inte avslöjar vilka adresser som används.
    if (response.error?.status === 429) {
      setError("För många försök. Vänta en stund och försök igen.");
      return;
    }

    setSent(true);
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Glömt lösenord</CardTitle>
        <CardDescription>
          Ange din e-postadress så skickar vi en länk där du kan välja ett nytt
          lösenord.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {sent ? (
          <Alert>
            <MailCheckIcon aria-hidden="true" />
            <AlertTitle>Kolla din e-post</AlertTitle>
            <AlertDescription>
              Om det finns ett konto med adressen har vi skickat en länk. Den
              gäller i en timme. Hittar du inget mejl? Titta i skräpposten.
            </AlertDescription>
          </Alert>
        ) : (
          <form method="post" onSubmit={handleSubmit}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="email">E-post</FieldLabel>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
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
                  Skicka länk
                </Button>
              </Field>
            </FieldGroup>
          </form>
        )}
      </CardContent>
      <CardFooter>
        <p className="text-sm text-muted-foreground">
          Kom du på det?{" "}
          <Link
            className="font-medium text-foreground underline underline-offset-4"
            href="/sign-in"
          >
            Logga in
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
