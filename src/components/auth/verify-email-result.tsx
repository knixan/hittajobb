import Link from "next/link";
import { redirect } from "next/navigation";
import { MailWarningIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { verifyEmailError, type VerifyEmailError } from "@/lib/verify-email";

/**
 * Lyckades verifieringen är användaren redan inloggad
 * (autoSignInAfterVerification) och skickas vidare till dashboard.
 */
export async function VerifyEmailOutcome({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const error = verifyEmailError((await searchParams).error);
  if (!error) {
    redirect("/dashboard");
  }

  return <VerifyEmailResult error={error} />;
}

/** Visas när verifieringslänken har gått ut eller inte fungerar. */
function VerifyEmailResult({ error }: { error: VerifyEmailError }) {
  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <MailWarningIcon
          aria-hidden="true"
          className="mb-2 size-6 text-destructive"
        />
        <CardTitle>
          {error === "expired" ? "Länken har gått ut" : "Länken fungerar inte"}
        </CardTitle>
        <CardDescription>
          {error === "expired"
            ? "Länken för att bekräfta din e-postadress gällde i 24 timmar."
            : "Länken är ogiltig eller har redan använts. Kontrollera att du kopierat hela länken från mejlet."}
        </CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground">
        <p>
          Logga in med din e-post och ditt lösenord, så skickar vi en ny länk.
          Har du redan bekräftat adressen kommer du in direkt.
        </p>
      </CardContent>
      <CardFooter>
        <Link href="/sign-in" className={buttonVariants({ size: "lg" })}>
          Logga in
        </Link>
      </CardFooter>
    </Card>
  );
}
