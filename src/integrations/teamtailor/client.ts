import "server-only";

import { z } from "zod";

import { cleanHtml } from "@/integrations/shared/html";
import { termMatches } from "@/integrations/shared/term-matching";

export const TEAMTAILOR_SITES = [
  {
    slug: "jobsolution",
    name: "Job Solution",
    baseUrl: "https://jobsolutionsweden.teamtailor.com",
  },
  {
    slug: "nexer-tech-talent",
    name: "Nexer Tech Talent",
    baseUrl: "https://techtalent.nexergroup.com",
  },
  { slug: "ants", name: "Ants", baseUrl: "https://jobb.ants.se" },
  {
    slug: "nexer-recruit",
    name: "Nexer Recruit",
    baseUrl: "https://lediga-jobb.nexerrecruit.com",
  },
  { slug: "amendo", name: "Amendo", baseUrl: "https://jobb.amendo.se" },
  {
    slug: "thalamus-it",
    name: "Thalamus IT",
    baseUrl: "https://jobb.thalamusit.se",
  },
  { slug: "zendr", name: "Zendr", baseUrl: "https://career.zendr.se" },
  { slug: "planima", name: "Planima", baseUrl: "https://jobb.planima.se" },
  { slug: "avaron", name: "Avaron", baseUrl: "https://jobs.avaron.se" },
] as const;

export const teamtailorHitSchema = z.object({
  id: z.string().min(1),
  url: z.string().url(),
  title: z.string().min(1),
  company: z.string().min(1),
  location: z.string().nullable(),
  description: z.string().nullable(),
  employmentType: z.string().nullable(),
  workplaceType: z.enum(["REMOTE", "HYBRID", "ONSITE", "UNKNOWN"]),
  publishedAt: z.string().nullable(),
  expiresAt: z.string().nullable(),
});

export type TeamtailorHit = z.infer<typeof teamtailorHitSchema>;
export type TeamtailorSite = (typeof TEAMTAILOR_SITES)[number];

const jobPostingSchema = z.object({
  "@type": z.literal("JobPosting"),
  title: z.string().min(1),
  description: z.string().optional(),
  datePosted: z.string().optional(),
  validThrough: z.string().optional(),
  employmentType: z.union([z.string(), z.array(z.string())]).optional(),
  jobLocationType: z.string().optional(),
  hiringOrganization: z.object({ name: z.string().min(1) }).optional(),
  jobLocation: z
    .union([
      z.object({
        address: z
          .object({
            addressLocality: z.string().nullish(),
            addressRegion: z.string().nullish(),
            addressCountry: z
              .union([z.string(), z.object({ name: z.string().optional() })])
              .optional(),
          })
          .optional(),
      }),
      z.array(
        z.object({
          address: z
            .object({
              addressLocality: z.string().nullish(),
              addressRegion: z.string().nullish(),
            })
            .optional(),
        }),
      ),
    ])
    .optional(),
});

export async function searchTeamtailorSite(
  site: TeamtailorSite,
  options: { keywords: string[]; locations: string[] },
) {
  const urls = await findMatchingJobUrls(site.baseUrl, options);
  const hits: TeamtailorHit[] = [];

  for (let index = 0; index < urls.length; index += 5) {
    const batch = urls.slice(index, index + 5);
    const results = await Promise.all(batch.map((url) => fetchJob(site, url)));
    hits.push(...results.filter((hit): hit is TeamtailorHit => hit !== null));
  }

  return { hits };
}

async function findMatchingJobUrls(
  baseUrl: string,
  options: { keywords: string[]; locations: string[] },
) {
  const urls = new Set<string>();
  for (let page = 1; page <= 5; page += 1) {
    const path = page === 1 ? "/jobs" : `/jobs/show_more?page=${page}`;
    const response = await fetch(new URL(path, baseUrl), requestOptions());
    if (!response.ok) {
      if (page > 1 && response.status === 404) break;
      throw new Error(`Teamtailor svarade med status ${response.status}.`);
    }

    const html = await response.text();
    const before = urls.size;
    for (const match of html.matchAll(
      /<a[^>]*href="([^"]*\/jobs\/[^"?#]+)"[^>]*>([\s\S]*?)<\/a>/gi,
    )) {
      const href = match[1];
      const cardText = cleanHtml(match[2] ?? "").toLocaleLowerCase("sv-SE");
      if (!href || !matchesProfile(cardText, options)) continue;
      urls.add(new URL(href, baseUrl).toString());
    }
    if (page > 1 && urls.size === before) break;
  }
  return [...urls];
}

/**
 * Kortets text (titel och ort) mot profilen. Roller matchas med synonymer, så
 * "Frontendutvecklare" hittar "Frontend Developer".
 */
export function matchesProfile(
  text: string,
  { keywords, locations }: { keywords: string[]; locations: string[] },
) {
  const keywordMatch = keywords.some((value) => termMatches(value, text));
  const locationMatch =
    locations.length === 0 ||
    locations.some((value) => text.includes(value.toLocaleLowerCase("sv-SE")));
  return keywordMatch && locationMatch;
}

async function fetchJob(site: TeamtailorSite, url: string) {
  const response = await fetch(url, requestOptions());
  if (!response.ok) return null;
  const html = await response.text();
  const script = html.match(
    /<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/i,
  )?.[1];
  if (!script) return null;

  let json: unknown;
  try {
    json = JSON.parse(script);
  } catch {
    return null;
  }
  const parsed = jobPostingSchema.safeParse(json);
  if (!parsed.success) return null;

  const posting = parsed.data;
  const locations = Array.isArray(posting.jobLocation)
    ? posting.jobLocation
    : posting.jobLocation
      ? [posting.jobLocation]
      : [];
  const location = locations
    .flatMap(({ address }) =>
      [address?.addressLocality, address?.addressRegion].filter(Boolean),
    )
    .filter((value, index, all) => all.indexOf(value) === index)
    .join(", ");
  const remote = posting.jobLocationType?.toUpperCase().includes("TELECOMMUTE");

  return teamtailorHitSchema.parse({
    id: `${new URL(site.baseUrl).hostname}:${new URL(url).pathname.slice("/jobs/".length)}`,
    url,
    title: posting.title,
    // Trimmas: Amendo skickar t.ex. "Amendo " med mellanslag på slutet.
    company: posting.hiringOrganization?.name.trim() || site.name,
    location: location || null,
    description: posting.description ? cleanHtml(posting.description) : null,
    employmentType: Array.isArray(posting.employmentType)
      ? posting.employmentType.join(", ")
      : (posting.employmentType ?? null),
    workplaceType: remote ? "REMOTE" : "UNKNOWN",
    publishedAt: posting.datePosted ?? null,
    expiresAt: posting.validThrough ?? null,
  });
}

function requestOptions(): RequestInit {
  return {
    headers: {
      Accept: "text/html",
      "User-Agent": "Jobbsamlaren/1.0 (+https://www.jobbsamlaren.se)",
    },
    signal: AbortSignal.timeout(15_000),
  };
}
