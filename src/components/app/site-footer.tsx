import Link from "next/link";
import { HeartHandshakeIcon, HeartIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { CONTACT_EMAIL, DONATION_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

export async function SiteFooter({ compact = false }: { compact?: boolean }) {
  // Året läses när sidan renderas och cachas med den (cacheComponents).
  "use cache";
  const year = new Date().getFullYear();

  if (compact) {
    return (
      <footer className="border-t border-border/70 bg-card/70">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-3 px-5 py-5 text-sm sm:flex-row sm:px-8">
          <nav aria-label="Juridik och kontakt">
            <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2">
              <li>
                <Link
                  href="/privacy"
                  className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  Integritetspolicy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  Villkor
                </Link>
              </li>
              <li>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  Kontakt
                </a>
              </li>
            </ul>
          </nav>
          <p className="text-xs text-muted-foreground">© {year} Jobbsamlaren</p>
        </div>
      </footer>
    );
  }

  return (
    <footer className="mt-auto border-t border-border/70 bg-card/70">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-5 py-8 text-sm sm:px-8 md:flex-row md:items-start md:justify-between">
        <div className="flex max-w-xl flex-col gap-2">
          <p className="inline-flex items-center gap-2 font-medium text-foreground">
            <HeartHandshakeIcon
              aria-hidden="true"
              className="size-4 shrink-0 text-brand-purple"
            />
            Ideellt arbete för alla som kämpar med att få ett jobb!
          </p>
          <p className="text-muted-foreground">
            Kod och Design av{" "}
            <a
              href="https://kodochdesign.se"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground underline underline-offset-4 hover:text-brand-purple"
            >
              Josefine Eriksson
              <span className="sr-only"> (öppnas i en ny flik)</span>
            </a>{" "}
            · Östergötland, Sverige
          </p>
          {/* En vanlig länk: inget skript eller cookies från PayPal på våra sidor. */}
          <a
            href={DONATION_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "mt-1 self-start",
            )}
          >
            <HeartIcon aria-hidden="true" className="text-brand-purple" />
            Stöd Jobbsamlaren via PayPal
            <span className="sr-only"> (öppnas i en ny flik)</span>
          </a>
        </div>

        <nav aria-label="Om tjänsten" className="flex flex-col gap-3">
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            <li>
              <Link
                href="/privacy"
                className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Integritetspolicy
              </Link>
            </li>
            <li>
              <Link
                href="/terms"
                className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Villkor
              </Link>
            </li>
            <li>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                {CONTACT_EMAIL}
              </a>
            </li>
          </ul>
          <p className="text-xs text-muted-foreground md:text-right">
            © {year} Jobbsamlaren
          </p>
        </nav>
      </div>
    </footer>
  );
}
