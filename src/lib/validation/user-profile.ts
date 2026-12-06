import { z } from "zod";

export const userProfileSchema = z.object({
  about: z.string().trim().max(2000, "Max 2 000 tecken."),
  experience: z
    .string()
    .trim()
    .min(10, "Beskriv din erfarenhet (minst 10 tecken).")
    .max(5000, "Max 5 000 tecken."),
  education: z.string().trim().max(3000, "Max 3 000 tecken."),
  strengths: z
    .string()
    .trim()
    .min(10, "Beskriv dina styrkor (minst 10 tecken).")
    .max(3000, "Max 3 000 tecken."),
  lookingFor: z
    .string()
    .trim()
    .min(10, "Beskriv vad du söker (minst 10 tecken).")
    .max(3000, "Max 3 000 tecken."),
  tonePreference: z.enum([
    "professionell",
    "personlig",
    "entusiastisk",
    "formell",
    "enkelt",
  ]),
});

export type UserProfileInput = z.infer<typeof userProfileSchema>;
