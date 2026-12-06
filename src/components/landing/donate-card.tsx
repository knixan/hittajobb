import { HeartHandshakeIcon, HeartIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { DONATION_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Kort på startsidan med länk till PayPals donationssida. */
export function DonateCard() {
  return (
    <section
      id="donera"
      aria-labelledby="donate-title"
      className="scroll-mt-6 flex flex-col items-center gap-5 rounded-[2rem] border border-border/70 bg-card/85 px-6 py-10 text-center shadow-[0_25px_65px_-42px_rgba(70,36,125,0.4)] sm:px-10"
    >
      <span className="flex size-14 items-center justify-center rounded-2xl bg-accent text-brand-purple">
        <HeartHandshakeIcon aria-hidden="true" className="size-7" />
      </span>
      <div className="flex max-w-2xl flex-col gap-3">
        <h2
          id="donate-title"
          className="font-heading text-3xl font-bold tracking-tight sm:text-4xl"
        >
          Stöd Jobbsamlaren
        </h2>
        <p className="text-muted-foreground">
          Jobbsamlaren är gratis och drivs ideellt. Vill du hjälpa till att
          hålla tjänsten igång kan du ge en frivillig gåva – valfritt belopp.
          Gåvorna går till drift: server, databas och domän. Betalningen sker
          hos PayPal.
        </p>
      </div>
      {/* En vanlig länk: inget skript eller cookies från PayPal på våra sidor. */}
      <a
        href={DONATION_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(buttonVariants({ size: "lg" }), "px-5")}
      >
        <HeartIcon aria-hidden="true" />
        Donera via PayPal
        <span className="sr-only"> (öppnas i en ny flik)</span>
      </a>
    </section>
  );
}
