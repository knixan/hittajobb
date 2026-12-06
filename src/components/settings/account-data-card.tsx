import Link from "next/link";
import { DownloadIcon, FileJsonIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function AccountDataCard() {
  return (
    <Card>
      <CardHeader>
        <FileJsonIcon
          aria-hidden="true"
          className="size-5 text-muted-foreground"
        />
        <CardTitle>Dina data</CardTitle>
        <CardDescription>
          Ladda ner allt vi har sparat om dig som en JSON-fil: konto,
          sökprofiler, Om mig, jobbmatchningar, jobbsidor och inloggningar.
          Gemini-nyckeln och lösenordet ingår aldrig. Läs mer i{" "}
          <Link
            href="/privacy"
            className="font-medium text-foreground underline underline-offset-4"
          >
            integritetspolicyn
          </Link>
          .
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Vanlig länk: route handlern svarar med en fil, inte en sida. */}
        <a
          href="/api/account/export"
          download
          className={buttonVariants({ variant: "outline" })}
        >
          <DownloadIcon data-icon="inline-start" aria-hidden="true" />
          Ladda ner mina data
        </a>
      </CardContent>
    </Card>
  );
}
