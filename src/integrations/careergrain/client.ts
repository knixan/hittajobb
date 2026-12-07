import "server-only";

import { z } from "zod";

import { httpUrlSchema } from "@/integrations/shared/http-url";

import { cleanHtml } from "@/integrations/shared/html";

const BASE_URL = "https://cg-jobstream-api.azurewebsites.net/api";
const PAGE_SIZE = 50;
const MAX_PAGES = 10;

export const CAREERGRAIN_BRANDS = ["Sogeti", "Capgemini"] as const;
export type CareergrainBrand = (typeof CAREERGRAIN_BRANDS)[number];

const apiJobSchema = z
  .object({
    id: z.string().min(1),
    brand: z.string().min(1),
    title: z.string().min(1),
    location: z.string().nullish(),
    description: z.string().nullish(),
    description_stripped: z.string().nullish(),
    contract_type: z.string().nullish(),
    apply_job_url: httpUrlSchema,
    indexed_at: z.string().nullish(),
  })
  .passthrough();

const apiResponseSchema = z.object({
  data: z.array(apiJobSchema),
  total: z.number().int().nonnegative(),
});

export const careergrainHitSchema = z.object({
  id: z.string().min(1),
  url: httpUrlSchema,
  title: z.string().min(1),
  company: z.string().min(1),
  location: z.string().nullable(),
  description: z.string().nullable(),
  employmentType: z.string().nullable(),
  workplaceType: z.enum(["REMOTE", "HYBRID", "ONSITE", "UNKNOWN"]),
  publishedAt: z.string().nullable(),
  raw: z.record(z.string(), z.unknown()),
});

export type CareergrainHit = z.infer<typeof careergrainHitSchema>;

export async function searchCareergrainBrand(
  brand: CareergrainBrand,
  options: { keywords: string[]; locations: string[] },
): Promise<{ hits: CareergrainHit[] }> {
  const hits = new Map<string, CareergrainHit>();
  const search = [...new Set(options.keywords.map((value) => value.trim()))]
    .filter(Boolean)
    .join(" ");

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const url = new URL("job-search", `${BASE_URL}/`);
    url.searchParams.set("brand", brand);
    url.searchParams.set("country_code", "se-en");
    url.searchParams.set("search", search);
    url.searchParams.set("size", String(PAGE_SIZE));
    url.searchParams.set("page", String(page));

    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "Jobbsamlaren/1.0 (+https://www.jobbsamlaren.se)",
      },
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      throw new Error(`CareerGrain svarade med status ${response.status}.`);
    }

    const parsed = apiResponseSchema.safeParse(await response.json());
    if (!parsed.success) {
      throw new Error("CareerGrain returnerade ett oväntat annonsformat.");
    }

    for (const job of parsed.data.data) {
      const description =
        job.description_stripped?.trim() ||
        (job.description ? cleanHtml(job.description) : null);
      const location = job.location?.trim() || null;
      if (!matchesLocation(location, description, options.locations)) continue;

      const hit = careergrainHitSchema.parse({
        id: `${job.brand.toLocaleLowerCase("sv-SE")}:${job.id}`,
        url: job.apply_job_url,
        title: job.title,
        company: job.brand,
        location,
        description,
        employmentType: job.contract_type?.trim() || null,
        workplaceType: inferWorkplaceType(location, description),
        publishedAt: job.indexed_at?.trim() || null,
        raw: job,
      });
      hits.set(hit.id, hit);
    }

    if (page * PAGE_SIZE >= parsed.data.total) break;
  }

  return { hits: [...hits.values()] };
}

function matchesLocation(
  location: string | null,
  description: string | null,
  locations: string[],
) {
  if (locations.length === 0) return true;
  const text = `${location ?? ""}\n${description ?? ""}`.toLocaleLowerCase(
    "sv-SE",
  );
  return locations.some((value) =>
    text.includes(value.toLocaleLowerCase("sv-SE")),
  );
}

function inferWorkplaceType(
  location: string | null,
  description: string | null,
) {
  const text = `${location ?? ""}\n${description ?? ""}`.toLocaleLowerCase(
    "sv-SE",
  );
  if (/hybrid|hybridarbete/.test(text)) return "HYBRID" as const;
  if (/remote|distansarbete|på distans/.test(text)) return "REMOTE" as const;
  return "UNKNOWN" as const;
}
