import { z } from "zod";

import { httpUrlSchema } from "@/lib/validation/http-url";

/** Högsta antal egna länkar per användare. */
export const MAX_JOB_SITE_LINKS = 50;

export const jobSiteLinkSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Fyll i ett namn.")
    .max(60, "Namnet får vara högst 60 tecken."),
  url: z
    .string()
    .trim()
    .min(1, "Fyll i en länk.")
    .max(2000, "Länken får vara högst 2 000 tecken.")
    .pipe(httpUrlSchema),
});

export const deleteJobSiteLinkSchema = z.object({
  id: z.string().trim().min(1).max(100),
});

export type JobSiteLinkInput = z.infer<typeof jobSiteLinkSchema>;
