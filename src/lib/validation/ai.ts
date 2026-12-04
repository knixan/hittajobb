import { z } from "zod";

export const classifyJobRequestSchema = z.object({
  jobId: z.string().cuid(),
  searchProfileId: z.string().cuid(),
});

export const jobClassificationSchema = z.object({
  relevanceScore: z.number().int().min(0).max(100),
  reasons: z.array(z.string().trim().min(1).max(240)).min(1).max(5),
  workplaceType: z.enum(["UNKNOWN", "REMOTE", "HYBRID", "ONSITE"]),
  seniority: z.enum(["UNKNOWN", "JUNIOR", "MID", "SENIOR", "LEAD"]),
  techStack: z.array(z.string().trim().min(1).max(80)).max(20),
});

export type JobClassification = z.infer<typeof jobClassificationSchema>;
