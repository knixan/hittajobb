import Link from "next/link";
import { CheckCircle2Icon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

export function AccountDeleted() {
  return (
    <div className="flex flex-col items-start gap-5 rounded-[2rem] border border-border/70 bg-card/95 p-6 text-card-foreground shadow-sm sm:p-10">
      <CheckCircle2Icon aria-hidden="true" className="size-9 text-success" />
      <h1 className="font-heading text-3xl font-bold tracking-tight">
        Ditt konto är raderat
      </h1>
      <p className="leading-7 text-muted-foreground">
        Kontot och all data som hörde till det är borttagna: sökprofiler, Om
        mig, jobbmatchningar, jobbsidor, AI-anrop och Gemini-nyckel. Tack för
        att du använde Jobbsamlaren, och lycka till med jobbsökandet!
      </p>
      <Link href="/" className={buttonVariants()}>
        Till startsidan
      </Link>
    </div>
  );
}
