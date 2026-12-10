import Link from "next/link";
import { MailCheckIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/** Visas efter registrering när e-postadressen måste bekräftas. */
export function CheckInbox({ email }: { email: string }) {
  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <MailCheckIcon
          aria-hidden="true"
          className="mb-2 size-6 text-primary"
        />
        <CardTitle>Kolla din inkorg</CardTitle>
        <CardDescription>
          Vi har skickat en länk till{" "}
          <span className="font-medium text-foreground">{email}</span>. Klicka
          på den för att bekräfta din e-postadress, så loggas du in.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm text-muted-foreground">
        <p>
          Länken gäller i 24 timmar. Hittar du inte mejlet, titta i skräpposten.
        </p>
        <p>
          Fick du inget mejl, eller har länken gått ut? Logga in med din e-post
          och ditt lösenord, så skickar vi en ny länk.
        </p>
      </CardContent>
      <CardFooter>
        <Link
          href="/sign-in"
          className={buttonVariants({ variant: "outline", size: "lg" })}
        >
          Till inloggningen
        </Link>
      </CardFooter>
    </Card>
  );
}
