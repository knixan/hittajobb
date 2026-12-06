"use client";

import {
  useActionState,
  useId,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { CheckIcon, SparklesIcon, Trash2Icon, XIcon } from "lucide-react";

import {
  saveSearchProfileAction,
  type SearchProfileActionState,
} from "@/app/(app)/profiles/actions";
import { TagInput } from "@/components/profiles/tag-input";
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  isWorkplaceLocation,
  JOB_SOURCE_OPTIONS,
  WORKPLACE_TYPE_OPTIONS,
} from "@/lib/job-sources";
import {
  suggestedMaxExperienceYears,
  type CvProfileSuggestion,
} from "@/lib/validation/cv";

type CvSuggestionCardProps = {
  suggestion: CvProfileSuggestion;
};

export function CvSuggestionCard({ suggestion }: CvSuggestionCardProps) {
  const fieldId = useId();
  const [state, formAction, actionPending] = useActionState(
    saveSearchProfileAction,
    { status: "idle", message: "" } satisfies SearchProfileActionState,
  );
  const [transitionPending, startTransition] = useTransition();
  const pending = actionPending || transitionPending;

  // onSubmit så att React inte tömmer formuläret när servern svarar med fel.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  if (state.status === "success") {
    return (
      <Card>
        <CardHeader>
          <CheckIcon aria-hidden="true" className="size-5 text-primary" />
          <CardTitle>{suggestion.name}</CardTitle>
          <CardDescription>
            <Badge variant="secondary">Sökprofil skapad</Badge>
          </CardDescription>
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
        <p className="text-sm text-muted-foreground">
          Bedömd nivå: {experienceLabel}
          {suggestion.estimatedYears !== null
            ? `, cirka ${suggestion.estimatedYears} år`
            : ""}
        </p>
        {suggestion.industries.length > 0 ? (
          <p className="text-sm text-muted-foreground">
            Branscher: {suggestion.industries.join(", ")}
          </p>
        ) : null}
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor={`${fieldId}-name`}>Profilnamn</FieldLabel>
              <Input
                id={`${fieldId}-name`}
                name="name"
                defaultValue={suggestion.name}
                minLength={2}
                maxLength={80}
                required
                disabled={pending}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${fieldId}-roles`}>Roller</FieldLabel>
              <TagInput
                id={`${fieldId}-roles`}
                name="roles"
                defaultValue={suggestion.roles}
                disabled={pending}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${fieldId}-keywords`}>
                Nyckelord (kompetenser och verktyg)
              </FieldLabel>
              <TagInput
                id={`${fieldId}-keywords`}
                name="keywords"
                defaultValue={suggestion.keywords}
                disabled={pending}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${fieldId}-locations`}>Platser</FieldLabel>
              <TagInput
                id={`${fieldId}-locations`}
                name="locations"
                defaultValue={suggestion.suggestedLocations.filter(
                  (location) => !isWorkplaceLocation(location),
                )}
                placeholder="Stockholm, Uppsala"
                disabled={pending}
              />
              <FieldDescription>
                Minst en plats krävs. Lägg till den om CV:t inte innehöll någon.
              </FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor={`${fieldId}-experience`}>
                Högsta erfarenhetskrav
              </FieldLabel>
              <Input
                id={`${fieldId}-experience`}
                name="maxExperienceYears"
                type="number"
                min={0}
                max={50}
                defaultValue={
                  suggestedMaxExperienceYears(suggestion.estimatedYears) ?? ""
                }
                disabled={pending}
              />
              <FieldDescription>
                År. Förvalt till din erfarenhet plus två år, så att annonser som
                kräver lite mer inte sorteras bort. Lämna tomt för obegränsat.
              </FieldDescription>
            </Field>
            <FieldSet>
              <FieldLegend>Arbetsformer</FieldLegend>
              <FieldGroup className="flex-row flex-wrap">
                {WORKPLACE_TYPE_OPTIONS.map(([value, label]) => {
                  const id = `${fieldId}-workplace-${value}`;
                  return (
                    <Field key={value} orientation="horizontal">
                      <Checkbox
                        id={id}
                        name="workplaceTypes"
                        value={value}
                        defaultChecked
                        disabled={pending}
                      />
                      <FieldLabel htmlFor={id}>{label}</FieldLabel>
                    </Field>
                  );
                })}
              </FieldGroup>
            </FieldSet>
            <FieldSet>
              <FieldLegend>Jobbkällor</FieldLegend>
              <FieldGroup className="flex-row flex-wrap">
                {JOB_SOURCE_OPTIONS.map(({ slug: value, label }) => {
                  const id = `${fieldId}-source-${value}`;
                  return (
                    <Field key={value} orientation="horizontal">
                      <Checkbox
                        id={id}
                        name="sourceSlugs"
                        value={value}
                        defaultChecked
                        disabled={pending}
                      />
                      <FieldLabel htmlFor={id}>{label}</FieldLabel>
                    </Field>
                  );
                })}
              </FieldGroup>
            </FieldSet>
            <input type="hidden" name="excludedTerms" value="" />
            <input type="hidden" name="active" value="true" />

            {state.status === "error" ? (
              <Alert variant="destructive">
                <XIcon aria-hidden="true" />
                <AlertDescription>{state.message}</AlertDescription>
              </Alert>
            ) : null}
          </FieldGroup>
        </CardContent>
        <CardFooter className="gap-2">
          <Button type="submit" size="sm" disabled={pending}>
            {pending ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <CheckIcon data-icon="inline-start" aria-hidden="true" />
            )}
            Skapa sökprofil
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setDismissed(true)}
            disabled={pending}
          >
            <Trash2Icon data-icon="inline-start" aria-hidden="true" />
            Avvisa förslag
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
