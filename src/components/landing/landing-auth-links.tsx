import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/session";

/** Länkarna i sidhuvudet för utloggade, eller Till mina jobb för inloggade. */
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
    <nav aria-label="Konto" className="flex items-center gap-2">
      <Link className={buttonVariants({ variant: "outline" })} href="/sign-in">
        Logga in
      </Link>
      <Link className={buttonVariants()} href="/sign-up">
        Registrera
      </Link>
    </nav>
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
        Registrera gratis
        <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
      </Link>
      <Link
        className={buttonVariants({ size: "lg", variant: "outline" })}
        href="#sa-funkar-det"
      >
        Så funkar det
      </Link>
    </div>
  );
}
