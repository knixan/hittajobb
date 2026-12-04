import { z } from "zod";

export const generateCoverLetterRequestSchema = z.object({
  jobId: z.string().cuid(),
  searchProfileId: z.string().cuid(),
});

export const coverLetterResponseSchema = z.object({
  coverLetter: z.string().min(100).max(10_000),
});

export type CoverLetterResponse = z.infer<typeof coverLetterResponseSchema>;
