import { z } from "zod";

export const MAX_CV_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_CV_TYPES = ["application/pdf", "text/plain"] as const;

export const cvSuggestionSchema = z.object({
  profiles: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(80),
        roles: z.array(z.string().trim().min(1).max(80)).min(1).max(10),
        keywords: z.array(z.string().trim().min(1).max(80)).max(30),
        suggestedLocations: z.array(z.string().trim().min(1).max(80)).max(10),
        experienceLevel: z.enum(["JUNIOR", "MID", "SENIOR", "LEAD", "UNKNOWN"]),
        estimatedYears: z.number().int().min(0).max(50).nullable(),
        reasoning: z.string().trim().min(1).max(500),
      }),
    )
    .min(1)
    .max(5),
});

export type CvSuggestion = z.infer<typeof cvSuggestionSchema>;
export type CvProfileSuggestion = CvSuggestion["profiles"][number];
