import { z } from "zod";

import { httpUrlSchema } from "@/lib/validation/http-url";

/** Högsta antal ansökningar per användare. */
export const MAX_JOB_APPLICATIONS = 1000;

/** Förslag i statusfältet. Användaren kan skriva vad hen vill. */
export const APPLICATION_STATUS_SUGGESTIONS = [
  "Skickad",
  "Intervju",
  "Erbjudande",
  "Avslag",
] as const;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Ett valfritt textfält: tomt blir null. */
function optionalText(max: number, message: string) {
  return z
    .string()
    .trim()
    .max(max, message)
    .transform((value) => value || null);
}

/**
 * Datum från <input type="date"> (ÅÅÅÅ-MM-DD). Sparas kl. 12 UTC så att dagen
 * blir densamma i svensk tid oavsett sommartid.
 */
export const appliedDateSchema = z
  .string()
  .trim()
  .min(1, "Fyll i datumet du sökte.")
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Ange datumet som ÅÅÅÅ-MM-DD.")
  // Date rullar över t.ex. 31 februari till mars; ett sådant datum finns inte.
  .refine((value) => {
    const date = new Date(`${value}T12:00:00.000Z`);
    return (
      !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
    );
  }, "Datumet finns inte.")
  .refine(
    (value) => value >= "2000-01-01",
    "Datumet kan inte vara före år 2000.",
  )
  // En dags marginal mot svensk tid, för den som söker sent på kvällen i en
  // annan tidszon.
  .refine(
    (value) => value <= toDateInputValue(new Date(Date.now() + DAY_MS)),
    "Datumet kan inte vara i framtiden.",
  )
  .transform((value) => new Date(`${value}T12:00:00.000Z`));

export const jobApplicationSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Fyll i jobbtiteln.")
    .max(200, "Titeln får vara högst 200 tecken."),
  company: z
    .string()
    .trim()
    .min(1, "Fyll i företaget.")
    .max(200, "Företaget får vara högst 200 tecken."),
  appliedAt: appliedDateSchema,
  location: optionalText(120, "Orten får vara högst 120 tecken."),
  url: z
    .string()
    .trim()
    .max(2000, "Länken får vara högst 2 000 tecken.")
    .pipe(z.union([z.literal(""), httpUrlSchema]))
    .transform((value) => value || null),
  status: optionalText(60, "Statusen får vara högst 60 tecken."),
  notes: optionalText(2000, "Anteckningen får vara högst 2 000 tecken."),
});

export const updateJobApplicationSchema = jobApplicationSchema.extend({
  id: z.string().trim().min(1).max(100),
});

/** Snabbväljaren på kortet: bara statusen ändras. Tomt tar bort statusen. */
export const jobApplicationStatusSchema = z.object({
  id: z.string().trim().min(1).max(100),
  status: optionalText(60, "Statusen får vara högst 60 tecken."),
});

export const deleteJobApplicationSchema = z.object({
  id: z.string().trim().min(1).max(100),
});

export type JobApplicationInput = z.infer<typeof jobApplicationSchema>;

/** Dagen i svensk tid som ÅÅÅÅ-MM-DD, för <input type="date">. */
export function toDateInputValue(date: Date) {
  // sv-SE skriver datum som ÅÅÅÅ-MM-DD.
  return date.toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
}
