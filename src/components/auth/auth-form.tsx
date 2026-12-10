"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircleIcon } from "lucide-react";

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
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { CheckInbox } from "@/components/auth/check-inbox";
import { PasswordInput } from "@/components/auth/password-input";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";
import { signInSchema, signUpSchema } from "@/lib/validation/auth";

type AuthFormProps = {
  mode: "sign-in" | "sign-up";
  /** Visa Glömt lösenord? Bara när e-post (Resend) är konfigurerad. */
  canResetPassword?: boolean;
};

export function AuthForm({ mode, canResetPassword = false }: AuthFormProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verificationSentTo, setVerificationSentTo] = useState<string | null>(
    null,
  );
  const isSignUp = mode === "sign-up";

  // onSubmit i stället för action={...}: React tömmer annars fälten efter
  // varje skickning, även när inloggningen misslyckas.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setPending(true);
    setError(null);

    const raw = {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      confirmPassword: String(formData.get("confirmPassword") ?? ""),
    };
    const result = isSignUp
      ? signUpSchema.safeParse(raw)
      : signInSchema.safeParse(raw);

    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Kontrollera formuläret.");
      setPending(false);
      return;
    }

    let response;
    try {
      response = isSignUp
        ? await authClient.signUp.email({
            name: raw.name,
            email: raw.email,
            password: raw.password,
          })
        : await authClient.signIn.email({
            email: raw.email,
            password: raw.password,
          });
    } catch {
      // Nätverksfel eller avbrutet anrop: släpp knappen i stället för att
      // låta den snurra för evigt.
      setError("Det gick inte att nå Jobbsamlaren. Försök igen.");
      setPending(false);
      return;
    }

    if (response.error) {
      setError(authErrorMessage(response.error, mode));
      setPending(false);
      return;
    }

    // Kräver servern bekräftad e-post skapas ingen session (token: null).
    // Samma svar ges för en adress som redan har ett konto, så vyn avslöjar
    // inte vilka adresser som finns.
    if (isSignUp && !response.data?.token) {
      setVerificationSentTo(raw.email);
      setPending(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  if (verificationSentTo) {
    return <CheckInbox email={verificationSentTo} />;
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>{isSignUp ? "Skapa konto" : "Välkommen tillbaka"}</CardTitle>
        <CardDescription>
          {isSignUp
            ? "Skapa ett konto för att spara sökprofiler och jobb."
            : "Logga in för att fortsätta till dina jobbmatchningar."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* method="post": skickas formuläret innan sidan blivit interaktiv
            hamnar e-post och lösenord aldrig i adressfältet. */}
        <form method="post" onSubmit={handleSubmit}>
          <FieldGroup>
            {isSignUp ? (
              <Field>
                <FieldLabel htmlFor="name">Namn</FieldLabel>
                <Input
                  id="name"
                  name="name"
                  autoComplete="name"
                  required
                  disabled={pending}
                />
              </Field>
            ) : null}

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

            <Field>
              <FieldLabel htmlFor="password">Lösenord</FieldLabel>
              <PasswordInput
                id="password"
                name="password"
                autoComplete={isSignUp ? "new-password" : "current-password"}
                minLength={8}
                required
                disabled={pending}
              />
              {isSignUp ? (
                <FieldDescription>Minst 8 tecken.</FieldDescription>
              ) : null}
              {!isSignUp && canResetPassword ? (
                <FieldDescription>
                  <Link
                    href="/forgot-password"
                    className="font-medium text-foreground underline underline-offset-4"
                  >
                    Glömt lösenord?
                  </Link>
                </FieldDescription>
              ) : null}
            </Field>

            {isSignUp ? (
              <Field>
                <FieldLabel htmlFor="confirmPassword">
                  Bekräfta lösenord
                </FieldLabel>
                <PasswordInput
                  id="confirmPassword"
                  name="confirmPassword"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  disabled={pending}
                />
              </Field>
            ) : null}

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
                {isSignUp ? "Skapa konto" : "Logga in"}
              </Button>
              <FieldError />
              {isSignUp ? (
                <FieldDescription>
                  Genom att skapa ett konto godkänner du{" "}
                  <Link href="/terms">villkoren</Link> och har tagit del av{" "}
                  <Link href="/privacy">integritetspolicyn</Link>.
                </FieldDescription>
              ) : null}
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
      <CardFooter>
        <p className="text-sm text-muted-foreground">
          {isSignUp ? "Har du redan ett konto?" : "Ny här?"}{" "}
          <Link
            className="font-medium text-foreground underline underline-offset-4"
            href={isSignUp ? "/sign-in" : "/sign-up"}
          >
            {isSignUp ? "Logga in" : "Skapa konto"}
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
