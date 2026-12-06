import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/session";

/** Knappen i sidhuvudet: Logga in, eller Till mina jobb för inloggade. */
export async function LandingHeaderLink() {
  const user = await getCurrentUser();
  return user ? (
    <Link className={buttonVariants({ variant: "outline" })} href="/dashboard">
      Till mina jobb
    </Link>
  ) : (
    <SignedOutHeaderLink />
  );
}

export function SignedOutHeaderLink() {
  return (
    <Link className={buttonVariants({ variant: "outline" })} href="/sign-in">
      Logga in
    </Link>
  );
}

/** Knapparna under rubriken: Kom igång, eller Till mina jobb för inloggade. */
export async function LandingCallToAction() {
  const user = await getCurrentUser();
  return user ? (
    <div className="flex flex-wrap gap-3">
      <Link className={buttonVariants({ size: "lg" })} href="/dashboard">
        Till mina jobb{" "}
        <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
      </Link>
    </div>
  ) : (
    <SignedOutCallToAction />
  );
}

export function SignedOutCallToAction() {
  return (
    <div className="flex flex-wrap gap-3">
      <Link className={buttonVariants({ size: "lg" })} href="/sign-up">
        Kom igång <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
      </Link>
      <Link
        className={buttonVariants({ size: "lg", variant: "outline" })}
        href="/sign-in"
      >
        Jag har redan ett konto
      </Link>
    </div>
  );
}
