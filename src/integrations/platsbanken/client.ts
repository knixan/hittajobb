import "server-only";

import { z } from "zod";

import { httpUrlSchema } from "@/integrations/shared/http-url";

const taxonomyValueSchema = z
  .object({
    label: z.string().nullable().optional(),
  })
  .passthrough()
  .nullable()
  .optional();

const addressSchema = z
  .object({
    city: z.string().nullable().optional(),
    municipality: z.string().nullable().optional(),
    region: z.string().nullable().optional(),
  })
  .passthrough()
  .nullable()
  .optional();

export const platsbankenHitSchema = z
  .object({
    id: z.string(),
    webpage_url: httpUrlSchema,
    headline: z.string(),
    application_deadline: z.string().nullable().optional(),
    description: z
      .object({ text: z.string().nullable().optional() })
      .passthrough()
      .nullable()
      .optional(),
    employer: z
      .object({
        name: z.string().nullable().optional(),
        workplace: z.string().nullable().optional(),
      })
      .passthrough()
      .nullable()
      .optional(),
    employment_type: taxonomyValueSchema,
    workplace_model: taxonomyValueSchema,
    workplace_address: addressSchema,
    publication_date: z.string().nullable().optional(),
  })
  .passthrough();

// Annonserna valideras var för sig (se searchPlatsbanken), så att en enda
// trasig annons inte fäller hela sökningen.
const searchResponseSchema = z
  .object({
    total: z.object({ value: z.number() }).passthrough(),
    hits: z.array(z.unknown()),
  })
  .passthrough();

export type PlatsbankenHit = z.infer<typeof platsbankenHitSchema>;

export type SearchPlatsbankenOptions = {
  keywords: string[];
  location?: string;
  limit?: number;
  offset?: number;
};

const JOB_SEARCH_ENDPOINT = "https://jobsearch.api.jobtechdev.se/search";

export async function searchPlatsbanken({
  keywords,
  location,
  limit = 100,
  offset = 0,
}: SearchPlatsbankenOptions) {
  const query = [...keywords, location].filter(Boolean).join(" ");
  const url = new URL(JOB_SEARCH_ENDPOINT);
  url.searchParams.set("q", query);
  url.searchParams.set("limit", String(Math.min(Math.max(limit, 1), 100)));
  url.searchParams.set("offset", String(Math.max(offset, 0)));

  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    throw new Error(`Platsbanken svarade med status ${response.status}.`);
  }

  const parsed = searchResponseSchema.safeParse(
    await response.json().catch(() => null),
  );
  if (!parsed.success) {
    throw new Error("Platsbanken returnerade ett oväntat svar.");
  }

  // Annonser som inte går att validera hoppas över.
  const hits = parsed.data.hits.flatMap((hit) => {
    const result = platsbankenHitSchema.safeParse(hit);
    return result.success ? [result.data] : [];
  });
  return { total: parsed.data.total, hits };
}
