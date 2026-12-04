"use client";

import { useActionState } from "react";
import { CheckIcon, SparklesIcon, XIcon } from "lucide-react";

import {
  saveSearchProfileAction,
  type SearchProfileActionState,
} from "@/app/(app)/profiles/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import type { CvProfileSuggestion } from "@/lib/validation/cv";

type CvSuggestionCardProps = {
  suggestion: CvProfileSuggestion;
};

export function CvSuggestionCard({ suggestion }: CvSuggestionCardProps) {
  const initialState: SearchProfileActionState = {
    status: "idle",
    message: "",
  };
  const [state, formAction, pending] = useActionState(
    saveSearchProfileAction,
    initialState,
  );

  if (state.status === "success") {
    return (
      <Card className="border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-950">
        <CardHeader>
          <CheckIcon aria-hidden="true" className="size-5 text-green-600" />
          <CardTitle>{suggestion.name}</CardTitle>
          <CardDescription>Sökprofil skapad!</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const experienceLabel = {
    JUNIOR: "Junior",
    MID: "Mellannivå",
    SENIOR: "Senior",
    LEAD: "Lead",
    UNKNOWN: "Okänd",
  }[suggestion.experienceLevel];

  return (
    <Card>
      <CardHeader>
        <SparklesIcon
          aria-hidden="true"
          className="size-5 text-muted-foreground"
        />
        <CardTitle>{suggestion.name}</CardTitle>
        <CardDescription>{suggestion.reasoning}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div>
          <p className="mb-1 text-xs font-medium text-muted-foreground">
            Roller
          </p>
          <div className="flex flex-wrap gap-1">
            {suggestion.roles.map((role) => (
              <Badge key={role} variant="secondary">
                {role}
              </Badge>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1 text-xs font-medium text-muted-foreground">
            Nyckelord
          </p>
          <div className="flex flex-wrap gap-1">
            {suggestion.keywords.map((kw) => (
              <Badge key={kw} variant="outline">
                {kw}
              </Badge>
            ))}
          </div>
        </div>
        <div className="flex gap-4 text-sm">
          <span>
            Erfarenhet:{" "}
            <strong>
              {experienceLabel}
              {suggestion.estimatedYears !== null
                ? ` (~${suggestion.estimatedYears} år)`
                : ""}
            </strong>
          </span>
          {suggestion.suggestedLocations.length > 0 ? (
            <span>
              Platser:{" "}
              <strong>{suggestion.suggestedLocations.join(", ")}</strong>
            </span>
          ) : null}
        </div>

        {state.status === "error" ? (
          <Alert variant="destructive">
            <XIcon aria-hidden="true" />
            <AlertDescription>{state.message}</AlertDescription>
          </Alert>
        ) : null}
      </CardContent>
      <CardFooter>
        <form action={formAction}>
          <input type="hidden" name="name" value={suggestion.name} />
          <input
            type="hidden"
            name="roles"
            value={suggestion.roles.join(", ")}
          />
          <input
            type="hidden"
            name="keywords"
            value={suggestion.keywords.join(", ")}
          />
          <input
            type="hidden"
            name="locations"
            value={suggestion.suggestedLocations.join(", ")}
          />
          <input type="hidden" name="workplaceTypes" value="REMOTE" />
          <input type="hidden" name="workplaceTypes" value="HYBRID" />
          <input type="hidden" name="workplaceTypes" value="ONSITE" />
          <input type="hidden" name="sourceSlugs" value="platsbanken" />
          <input type="hidden" name="active" value="true" />
          {suggestion.estimatedYears !== null ? (
            <input
              type="hidden"
              name="maxExperienceYears"
              value={suggestion.estimatedYears}
            />
          ) : null}
          <Button type="submit" size="sm" disabled={pending}>
            {pending ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <CheckIcon data-icon="inline-start" aria-hidden="true" />
            )}
            Skapa sökprofil
          </Button>
        </form>
      </CardFooter>
    </Card>
  );
}
