import { z } from "zod";

/** Högsta antal egna länkar per användare. */
export const MAX_JOB_SITE_LINKS = 50;

export const jobSiteLinkSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Fyll i ett namn.")
    .max(60, "Namnet får vara högst 60 tecken."),
  // Bara http(s) och ett riktigt domännamn, så att t.ex. javascript:-länkar
  // aldrig hamnar i en href.
  url: z
    .string()
    .trim()
    .min(1, "Fyll i en länk.")
    .max(2000, "Länken får vara högst 2 000 tecken.")
    .pipe(
      z.url({
        protocol: /^https?$/,
        hostname: z.regexes.domain,
        error: "Ange en hel webbadress som börjar med https://",
      }),
    ),
});

export const deleteJobSiteLinkSchema = z.object({
  id: z.string().trim().min(1).max(100),
});

export type JobSiteLinkInput = z.infer<typeof jobSiteLinkSchema>;
