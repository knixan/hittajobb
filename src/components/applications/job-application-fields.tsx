import type { JobApplicationFormValues } from "@/app/(app)/applications/actions";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { APPLICATION_STATUS_SUGGESTIONS } from "@/lib/validation/job-application";

type JobApplicationFieldsProps = {
  /** Prefix för id:n, så att två formulär på sidan inte krockar. */
  idPrefix: string;
  defaultValues: JobApplicationFormValues;
  /** Senaste dag som går att välja, i svensk tid. */
  maxDate: string;
  disabled?: boolean;
};

/** Fälten för en ansökan. Samma i Lägg till och Redigera. */
export function JobApplicationFields({
  idPrefix,
  defaultValues,
  maxDate,
  disabled,
}: JobApplicationFieldsProps) {
  const id = (field: string) => `${idPrefix}-${field}`;

  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor={id("title")}>Jobbtitel</FieldLabel>
        <Input
          id={id("title")}
          name="title"
          defaultValue={defaultValues.title}
          placeholder="T.ex. Frontendutvecklare"
          maxLength={200}
          required
          disabled={disabled}
        />
      </Field>

      <Field>
        <FieldLabel htmlFor={id("company")}>Företag</FieldLabel>
        <Input
          id={id("company")}
          name="company"
          defaultValue={defaultValues.company}
          maxLength={200}
          required
          disabled={disabled}
        />
      </Field>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor={id("appliedAt")}>Sökt den</FieldLabel>
          <Input
            id={id("appliedAt")}
            name="appliedAt"
            type="date"
            defaultValue={defaultValues.appliedAt}
            max={maxDate}
            min="2000-01-01"
            required
            disabled={disabled}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor={id("location")}>Ort (valfritt)</FieldLabel>
          <Input
            id={id("location")}
            name="location"
            defaultValue={defaultValues.location}
            maxLength={120}
            disabled={disabled}
          />
        </Field>
      </div>

      <Field>
        <FieldLabel htmlFor={id("status")}>Status (valfritt)</FieldLabel>
        <Input
          id={id("status")}
          name="status"
          defaultValue={defaultValues.status}
          list={id("status-suggestions")}
          placeholder="T.ex. Skickad eller Intervju"
          maxLength={60}
          disabled={disabled}
          aria-describedby={id("status-description")}
        />
        <datalist id={id("status-suggestions")}>
          {APPLICATION_STATUS_SUGGESTIONS.map((suggestion) => (
            <option key={suggestion} value={suggestion} />
          ))}
        </datalist>
        <FieldDescription id={id("status-description")}>
          Välj ett förslag eller skriv egen text.
        </FieldDescription>
      </Field>

      <Field>
        <FieldLabel htmlFor={id("url")}>
          Länk till annonsen (valfritt)
        </FieldLabel>
        <Input
          id={id("url")}
          name="url"
          type="url"
          inputMode="url"
          defaultValue={defaultValues.url}
          placeholder="https://…"
          maxLength={2000}
          disabled={disabled}
        />
      </Field>

      <Field>
        <FieldLabel htmlFor={id("notes")}>Anteckning (valfritt)</FieldLabel>
        <Textarea
          id={id("notes")}
          name="notes"
          defaultValue={defaultValues.notes}
          placeholder="T.ex. kontaktperson eller vad du skickade med"
          maxLength={2000}
          disabled={disabled}
        />
      </Field>
    </FieldGroup>
  );
}
