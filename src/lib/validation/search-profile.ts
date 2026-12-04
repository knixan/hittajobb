import { z } from "zod";

import { JOB_SOURCE_SLUGS } from "@/lib/job-sources";

const commaSeparatedList = (required: boolean) =>
  z
    .string()
    .transform((value) =>
      [
        ...new Set(
          value
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
        ),
      ].slice(0, 30),
    )
    .refine((items) => !required || items.length > 0, "Ange minst ett värde.")
    .refine(
      (items) => items.every((item) => item.length <= 80),
      "Varje värde får vara högst 80 tecken.",
    );

export const searchProfileSchema = z.object({
  id: z.string().cuid().optional(),
  name: z
    .string()
    .trim()
    .min(2, "Namnet måste innehålla minst 2 tecken.")
    .max(80, "Namnet får vara högst 80 tecken."),
  roles: commaSeparatedList(true),
  keywords: commaSeparatedList(true),
  locations: commaSeparatedList(true),
  workplaceTypes: z
    .array(z.enum(["REMOTE", "HYBRID", "ONSITE"]))
    .min(1, "Välj minst en arbetsform."),
  excludedTerms: commaSeparatedList(false),
  maxExperienceYears: z.preprocess(
    (value) => (value === "" || value === null ? undefined : value),
    z.coerce.number().int().min(0).max(50).optional(),
  ),
  sourceSlugs: z
    .array(z.enum(JOB_SOURCE_SLUGS))
    .min(1, "Välj minst en jobkälla."),
  active: z.boolean(),
});

export const searchProfileIdSchema = z.string().cuid();
