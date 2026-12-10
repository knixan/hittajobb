import type { ReactNode } from "react";
import Link from "next/link";
import {
  CheckIcon,
  FileTextIcon,
  KeyRoundIcon,
  PlusIcon,
  UserIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

type GettingStartedProps = {
  hasGeminiKey: boolean;
  hasUserProfile: boolean;
};

const changeLinkClassName =
  "text-sm font-medium text-primary underline-offset-4 hover:underline";

/**
 * Jobb-sidan för en användare utan sökprofil: hur appen funkar och vad som
 * behövs. Stegen bockas av utifrån det som redan är sparat.
 */
export function GettingStarted({
  hasGeminiKey,
  hasUserProfile,
}: GettingStartedProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="text-xl">Kom igång</h2>
        </CardTitle>
        <CardDescription className="max-w-2xl leading-6">
          Du beskriver vad du söker i en sökprofil. Jobbsamlaren hämtar jobb
          från Platsbanken, ITjobb.se, företagens karriärsidor och kommunernas
          jobbsidor, och sorterar dem efter hur väl de passar.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="flex flex-col divide-y divide-border">
          <Step
            number={1}
            title="Skapa en sökprofil"
            required
            done={false}
            description="Roller, nyckelord, platser och arbetsform som jobben matchas mot."
          >
            <div className="flex flex-wrap gap-2">
              <Link
                href="/profiles?tab=new"
                className={buttonVariants({ size: "sm" })}
              >
                <PlusIcon data-icon="inline-start" aria-hidden="true" />
                Skapa sökprofil
              </Link>
              <Link
                href="/profiles?tab=cv"
                className={buttonVariants({ size: "sm", variant: "outline" })}
              >
                <FileTextIcon data-icon="inline-start" aria-hidden="true" />
                Skapa från CV
              </Link>
            </div>
            {hasGeminiKey ? null : (
              <p className="text-xs text-muted-foreground">
                Skapa från CV kräver en Gemini-nyckel (steg 2).
              </p>
            )}
          </Step>

          <Step
            number={2}
            title="Lägg till Gemini-nyckel"
            done={hasGeminiKey}
            description="Med din egen nyckel från Google AI Studio rankas jobben mot profilen, och du kan få profilförslag från ditt CV och förslag på personliga brev."
          >
            {hasGeminiKey ? (
              <Link href="/settings" className={changeLinkClassName}>
                Ändra
              </Link>
            ) : (
              <Link
                href="/settings"
                className={buttonVariants({ size: "sm", variant: "outline" })}
              >
                <KeyRoundIcon data-icon="inline-start" aria-hidden="true" />
                Lägg till Gemini-nyckel
              </Link>
            )}
          </Step>

          <Step
            number={3}
            title="Fyll i Om mig"
            done={hasUserProfile}
            description="Din erfarenhet, dina styrkor och vad du söker. Används när AI skriver förslag på personliga brev."
          >
            {hasUserProfile ? (
              <Link href="/profile" className={changeLinkClassName}>
                Ändra
              </Link>
            ) : (
              <Link
                href="/profile"
                className={buttonVariants({ size: "sm", variant: "outline" })}
              >
                <UserIcon data-icon="inline-start" aria-hidden="true" />
                Fyll i Om mig
              </Link>
            )}
          </Step>
        </ol>
      </CardContent>
    </Card>
  );
}

function Step({
  number,
  title,
  required = false,
  done,
  description,
  children,
}: {
  number: number;
  title: string;
  required?: boolean;
  done: boolean;
  description: string;
  children: ReactNode;
}) {
  return (
    <li className="flex gap-4 py-5 first:pt-0 last:pb-0">
      <span
        aria-hidden="true"
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
          done
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-foreground",
        )}
      >
        {done ? <CheckIcon className="size-4" /> : number}
      </span>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold text-foreground">{title}</h3>
          <Badge variant={required ? "default" : "secondary"}>
            {required ? "Krävs" : "Valfritt"}
          </Badge>
          {done ? (
            <span className="text-sm font-medium text-primary">Klart</span>
          ) : null}
        </div>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
          {description}
        </p>
        {children}
      </div>
    </li>
  );
}
