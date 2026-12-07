"use client";

import { useActionState } from "react";
import { CheckCircle2Icon, CircleAlertIcon, UserIcon } from "lucide-react";

import {
  saveUserProfileAction,
  type UserProfileActionState,
} from "@/app/(app)/profile/actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";

type UserProfileFormProps = {
  about: string;
  experience: string;
  projects: string;
  education: string;
  strengths: string;
  lookingFor: string;
  tonePreference: string;
};

const toneOptions = [
  { value: "professionell", label: "Professionell" },
  { value: "personlig", label: "Personlig" },
  { value: "entusiastisk", label: "Entusiastisk" },
  { value: "formell", label: "Formell" },
  { value: "enkelt", label: "Enkelt" },
];

export function UserProfileForm({
  about,
  experience,
  projects,
  education,
  strengths,
  lookingFor,
  tonePreference,
}: UserProfileFormProps) {
  const initialState: UserProfileActionState = {
    status: "idle",
    message: "",
  };
  const [state, formAction, pending] = useActionState(
    saveUserProfileAction,
    initialState,
  );

  return (
    <Card>
      <CardHeader>
        <UserIcon aria-hidden="true" className="size-5 text-muted-foreground" />
        <CardTitle>Om mig</CardTitle>
        <CardDescription>
          Den här informationen används för att generera personliga brev
          anpassade till jobbannonser.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="about">Om mig</FieldLabel>
              <Textarea
                id="about"
                name="about"
                defaultValue={about}
                placeholder="En kort presentation: vem du är, var du bor och vad som driver dig…"
                aria-describedby="about-description"
                disabled={pending}
              />
              <FieldDescription id="about-description">
                Frivilligt.
              </FieldDescription>
            </Field>

            <Field>
              <FieldLabel htmlFor="experience">Erfarenhet</FieldLabel>
              <Textarea
                id="experience"
                name="experience"
                defaultValue={experience}
                placeholder="Beskriv din arbetslivserfarenhet, roller och branscher du jobbat inom…"
                required
                disabled={pending}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="projects">Projekt</FieldLabel>
              <Textarea
                id="projects"
                name="projects"
                defaultValue={projects}
                placeholder="Egna projekt, kunduppdrag eller skolprojekt: vad du byggde, med vad och vilken roll du hade…"
                aria-describedby="projects-description"
                disabled={pending}
              />
              <FieldDescription id="projects-description">
                Frivilligt.
              </FieldDescription>
            </Field>

            <Field>
              <FieldLabel htmlFor="education">Utbildning</FieldLabel>
              <Textarea
                id="education"
                name="education"
                defaultValue={education}
                placeholder="Utbildningar, kurser och examen, t.ex. YH-utbildning till frontendutvecklare 2024–2026…"
                aria-describedby="education-description"
                disabled={pending}
              />
              <FieldDescription id="education-description">
                Frivilligt.
              </FieldDescription>
            </Field>

            <Field>
              <FieldLabel htmlFor="strengths">
                Styrkor och kompetenser
              </FieldLabel>
              <Textarea
                id="strengths"
                name="strengths"
                defaultValue={strengths}
                placeholder="Vad är du bra på? Tekniker, mjuka kompetenser, certifieringar…"
                required
                disabled={pending}
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="lookingFor">Vad söker du?</FieldLabel>
              <Textarea
                id="lookingFor"
                name="lookingFor"
                defaultValue={lookingFor}
                placeholder="Vad är viktigt för dig i nästa jobb? T.ex. team, utvecklingsmöjligheter eller typ av produkt…"
                aria-describedby="lookingFor-description"
                disabled={pending}
              />
              <FieldDescription id="lookingFor-description">
                Frivilligt. Annonsen styr vilken roll brevet handlar om, så här
                räcker det med vad du värdesätter.
              </FieldDescription>
            </Field>

            <Field>
              <FieldLabel htmlFor="tonePreference">Tonläge i brev</FieldLabel>
              <Select
                name="tonePreference"
                items={toneOptions}
                defaultValue={tonePreference}
                disabled={pending}
              >
                <SelectTrigger
                  id="tonePreference"
                  className="w-full rounded-xl data-[size=default]:h-10"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {toneOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            {state.status !== "idle" ? (
              <Alert
                variant={state.status === "error" ? "destructive" : "default"}
              >
                {state.status === "success" ? (
                  <CheckCircle2Icon aria-hidden="true" />
                ) : (
                  <CircleAlertIcon aria-hidden="true" />
                )}
                <AlertTitle>
                  {state.status === "success" ? "Sparat" : "Det gick inte"}
                </AlertTitle>
                <AlertDescription>{state.message}</AlertDescription>
              </Alert>
            ) : null}

            <Field orientation="horizontal">
              <Button type="submit" disabled={pending}>
                {pending ? <Spinner data-icon="inline-start" /> : null}
                Spara profil
              </Button>
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
