"use client";

import { useActionState } from "react";
import { CheckCircle2Icon, CircleAlertIcon, SaveIcon } from "lucide-react";

import {
  saveSearchProfileAction,
  type SearchProfileActionState,
} from "@/app/(app)/profiles/actions";
import { TagInput } from "@/components/profiles/tag-input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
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
import { JOB_SOURCE_OPTIONS, WORKPLACE_TYPE_OPTIONS } from "@/lib/job-sources";

type SearchProfileFormProps = {
  profile?: {
    id: string;
    name: string;
    roles: string[];
    keywords: string[];
    locations: string[];
    workplaceTypes: Array<"REMOTE" | "HYBRID" | "ONSITE" | "UNKNOWN">;
    excludedTerms: string[];
    maxExperienceYears: number | null;
    sourceSlugs: string[];
    active: boolean;
  };
};

export function SearchProfileForm({ profile }: SearchProfileFormProps) {
  const initialState: SearchProfileActionState = {
    status: "idle",
    message: "",
  };
  const [state, formAction, pending] = useActionState(
    saveSearchProfileAction,
    initialState,
  );

  return (
    <form action={formAction}>
      {profile ? <input type="hidden" name="id" value={profile.id} /> : null}
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor={`name-${profile?.id ?? "new"}`}>Namn</FieldLabel>
          <Input
            id={`name-${profile?.id ?? "new"}`}
            name="name"
            defaultValue={profile?.name}
            placeholder="Till exempel Senior frontend"
            required
            minLength={2}
            maxLength={80}
            disabled={pending}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`roles-${profile?.id ?? "new"}`}>
            Roller och jobbtitlar
          </FieldLabel>
          <TagInput
            id={`roles-${profile?.id ?? "new"}`}
            name="roles"
            defaultValue={profile?.roles}
            placeholder="Frontendutvecklare, Webbutvecklare"
            disabled={pending}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={`keywords-${profile?.id ?? "new"}`}>
            Nyckelord
          </FieldLabel>
          <TagInput
            id={`keywords-${profile?.id ?? "new"}`}
            name="keywords"
            defaultValue={profile?.keywords}
            placeholder="React, TypeScript, Next.js"
            disabled={pending}
          />
          <FieldDescription>
            Skriv ett värde och tryck Enter eller komma för att lägga till det.
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor={`locations-${profile?.id ?? "new"}`}>
            Platser
          </FieldLabel>
          <TagInput
            id={`locations-${profile?.id ?? "new"}`}
            name="locations"
            defaultValue={profile?.locations}
            placeholder="Stockholm, Remote"
            disabled={pending}
          />
          <FieldDescription>
            Skriv ett värde och tryck Enter eller komma för att lägga till det.
          </FieldDescription>
        </Field>
        <FieldSet>
          <FieldLegend>Arbetsformer</FieldLegend>
          <FieldGroup className="flex-row flex-wrap gap-x-5 gap-y-3">
            {WORKPLACE_TYPE_OPTIONS.map(([value, label]) => {
              const id = `workplace-${value}-${profile?.id ?? "new"}`;
              return (
                <Field
                  key={value}
                  orientation="horizontal"
                  className="w-auto shrink-0"
                >
                  <Checkbox
                    id={id}
                    name="workplaceTypes"
                    value={value}
                    defaultChecked={
                      profile?.workplaceTypes.includes(
                        value as "REMOTE" | "HYBRID" | "ONSITE",
                      ) ?? true
                    }
                    disabled={pending}
                  />
                  <FieldLabel htmlFor={id}>{label}</FieldLabel>
                </Field>
              );
            })}
          </FieldGroup>
        </FieldSet>
        <Field>
          <FieldLabel htmlFor={`excluded-${profile?.id ?? "new"}`}>
            Exkludera titlar och nyckelord
          </FieldLabel>
          <TagInput
            id={`excluded-${profile?.id ?? "new"}`}
            name="excludedTerms"
            defaultValue={profile?.excludedTerms}
            placeholder="Chef, Lead, rekryterare"
            disabled={pending}
          />
          <FieldDescription>
            Jobb som uttryckligen innehåller något av dessa värden sorteras
            bort.
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor={`experience-${profile?.id ?? "new"}`}>
            Högsta erfarenhetskrav
          </FieldLabel>
          <Input
            id={`experience-${profile?.id ?? "new"}`}
            name="maxExperienceYears"
            type="number"
            min={0}
            max={50}
            defaultValue={profile?.maxExperienceYears ?? ""}
            placeholder="Till exempel 5"
            disabled={pending}
          />
          <FieldDescription>År. Lämna tomt för obegränsat.</FieldDescription>
        </Field>
        <FieldSet>
          <FieldLegend>Jobbkällor</FieldLegend>
          <FieldGroup className="grid grid-cols-2 gap-x-4 gap-y-3">
            {JOB_SOURCE_OPTIONS.map(({ slug: value, label }) => {
              const id = `source-${value}-${profile?.id ?? "new"}`;
              return (
                <Field key={value} orientation="horizontal">
                  <Checkbox
                    id={id}
                    name="sourceSlugs"
                    value={value}
                    defaultChecked={
                      profile?.sourceSlugs.includes(value!) ?? true
                    }
                    disabled={pending}
                  />
                  <FieldLabel htmlFor={id}>{label}</FieldLabel>
                </Field>
              );
            })}
          </FieldGroup>
        </FieldSet>
        <Field orientation="horizontal">
          <Checkbox
            id={`active-${profile?.id ?? "new"}`}
            name="active"
            value="true"
            defaultChecked={profile?.active ?? true}
            disabled={pending}
          />
          <FieldLabel htmlFor={`active-${profile?.id ?? "new"}`}>
            Aktiv sökprofil
          </FieldLabel>
        </Field>

        {state.status !== "idle" ? (
          <Alert variant={state.status === "error" ? "destructive" : "default"}>
            {state.status === "error" ? (
              <CircleAlertIcon aria-hidden="true" />
            ) : (
              <CheckCircle2Icon aria-hidden="true" />
            )}
            <AlertDescription>{state.message}</AlertDescription>
          </Alert>
        ) : null}

        <Button type="submit" disabled={pending}>
          {pending ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <SaveIcon data-icon="inline-start" aria-hidden="true" />
          )}
          {profile ? "Spara ändringar" : "Skapa sökprofil"}
        </Button>
      </FieldGroup>
    </form>
  );
}
