import Link from "next/link";
import { HeartHandshakeIcon } from "lucide-react";

import { CONTACT_EMAIL } from "@/lib/site";

export async function SiteFooter() {
  // Året läses när sidan renderas och cachas med den (cacheComponents).
  "use cache";
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-border/70 bg-white/70">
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
