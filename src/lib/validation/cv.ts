import { z } from "zod";

export const MAX_CV_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_CV_TYPES = ["application/pdf", "text/plain"] as const;

export type AllowedCvType = (typeof ALLOWED_CV_TYPES)[number];

export function hasValidCvSignature(bytes: Uint8Array, type: AllowedCvType) {
  if (type === "application/pdf") {
    return (
      bytes.length >= 5 &&
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46 &&
      bytes[4] === 0x2d
    );
  }

  return !bytes.subarray(0, Math.min(bytes.length, 8_192)).includes(0);
}

export const cvSuggestionSchema = z.object({
  profiles: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(80),
        roles: z.array(z.string().trim().min(1).max(80)).min(1).max(10),
        keywords: z.array(z.string().trim().min(1).max(80)).max(30),
        industries: z.array(z.string().trim().min(1).max(80)).max(10),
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
