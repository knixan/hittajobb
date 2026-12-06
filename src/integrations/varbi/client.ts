import "server-only";

import { z } from "zod";

import { mapWithConcurrency } from "@/integrations/shared/concurrency";
import {
  countiesForPlace,
  namesCounty,
  normalizePlace,
} from "@/integrations/shared/counties";
import { cleanHtml, decodeHtml } from "@/integrations/shared/html";
import type {
  FetchedHits,
  ScrapedJobHit,
} from "@/integrations/shared/scraped-sync";
import { termMatches } from "@/integrations/shared/term-matching";
import {
  VARBI_EMPLOYERS,
  type VarbiEmployer,
} from "@/integrations/varbi/employers";

/** Annonssidor som hämtas samtidigt per arbetsgivare. */
const DETAIL_CONCURRENCY = 5;

/**
 * Högst så många annonssidor per arbetsgivare och synk (VGR och Region
 * Stockholm har runt 120 sjuksköterskejobb). Fler träffar än så räknas som
 * ofullständig hämtning, så att inga gamla träffar tas bort.
 */
const MAX_DETAILS_PER_EMPLOYER = 250;

export const varbiItemSchema = z.object({
  jobId: z.string().regex(/^\d+$/),
  title: z.string().min(2),
  description: z.string().nullable(),
  publishedAt: z.string().nullable(),
});

export type VarbiItem = z.infer<typeof varbiItemSchema>;

export const varbiDetailsSchema = z.object({
  town: z.string().nullable(),
  county: z.string().nullable(),
  employmentType: z.string().nullable(),
  expiresAt: z.string().nullable(),
});

export type VarbiDetails = z.infer<typeof varbiDetailsSchema>;

type SearchOptions = { keywords: string[]; locations: string[] };

/** Jobb hos de kommuner och regioner som profilens orter pekar på. */
export async function searchVarbiJobs({
  keywords,
  locations,
}: SearchOptions): Promise<FetchedHits> {
  const employers = selectVarbiEmployers(locations);
  const settled = await Promise.allSettled(
    employers.map((employer) =>
      searchEmployer(employer, { keywords, locations }),
    ),
  );

  if (
    settled.length > 0 &&
    settled.every((result) => result.status === "rejected")
  ) {
    throw new Error("Ingen kommun eller region på Varbi kunde hämtas.");
  }

  return {
    hits: settled.flatMap((result) =>
      result.status === "fulfilled" ? result.value.hits : [],
    ),
    complete: settled.every(
      (result) => result.status === "fulfilled" && result.value.complete,
    ),
  };
}

/**
 * En kommun väljs när profilen anger kommunen eller dess län. En region väljs
 * när profilen anger länet eller en kommun i länet, t.ex. Borås för
 * Västra Götalandsregionen.
 */
export function selectVarbiEmployers(locations: string[]) {
  return VARBI_EMPLOYERS.filter((employer: VarbiEmployer) =>
    locations.some((location) =>
      employer.kind === "REGION"
        ? countiesForPlace(location).includes(employer.county)
        : normalizePlace(location) ===
            normalizePlace(employer.municipality ?? "") ||
          namesCounty(location, employer.county),
    ),
  );
}

/**
 * Regionjobb behålls när annonsens ort eller län stämmer med profilen. En
 * profil med Borås får inte VGR:s jobb i Skövde, men en med Västra Götaland
 * får alla. Saknar annonsen både ort och län behålls den: regionen valdes
 * redan efter profilens ort, och jobbet sparas med regionens län.
 */
export function matchesRegionLocation(
  details: VarbiDetails,
  locations: string[],
) {
  if (!details.town && !details.county) return true;
  return locations.some((location) => {
    const normalized = normalizePlace(location);
    if (details.town && normalizePlace(details.town) === normalized) {
      return true;
    }
    return Boolean(details.county && namesCounty(location, details.county));
  });
}

async function searchEmployer(
  employer: VarbiEmployer,
  { keywords, locations }: SearchOptions,
): Promise<FetchedHits> {
  const rss = await fetchText(
    `https://${employer.customer}.varbi.com/what:rssfeed/`,
    employer.name,
  );
  const matching = parseVarbiRss(rss).filter((item) =>
    keywords.some((keyword) => termMatches(keyword, item.title)),
  );
  const selected = matching.slice(0, MAX_DETAILS_PER_EMPLOYER);

  let complete = selected.length === matching.length;
  const results = await mapWithConcurrency(
    selected,
    DETAIL_CONCURRENCY,
    async (item) => {
      const url = jobUrl(employer, item.jobId);
      try {
        const details = parseVarbiDetails(await fetchText(url, employer.name));
        return { item, url, details };
      } catch {
        // Utan annonssidan vet vi inte orten. Jobbet hoppas över den här
        // gången och synken räknas som ofullständig.
        complete = false;
        return null;
      }
    },
  );

  const hits: ScrapedJobHit[] = [];
  for (const result of results) {
    if (!result) continue;
    const { item, url, details } = result;
    if (
      employer.kind === "REGION" &&
      !matchesRegionLocation(details, locations)
    ) {
      continue;
    }
    hits.push({
      id: `varbi:${employer.customer}:${item.jobId}`,
      url,
      title: item.title,
      company: employer.name,
      location:
        [details.town, details.county].filter(Boolean).join(", ") ||
        employer.municipality ||
        employer.county,
      description: item.description,
      publishedAt: item.publishedAt,
      expiresAt: details.expiresAt,
      employmentType: details.employmentType,
      workplaceType: "UNKNOWN",
      raw: { varbiCustomer: employer.customer, varbiJobId: item.jobId },
    });
  }
  return { hits, complete };
}

/** Annonserna i ett Varbi-flöde. Poster utan jobb-id hoppas över. */
export function parseVarbiRss(xml: string): VarbiItem[] {
  const items: VarbiItem[] = [];
  for (const [, item = ""] of xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)) {
    const link = tag(item, "link") ?? tag(item, "guid") ?? "";
    const parsed = varbiItemSchema.safeParse({
      jobId: link.match(/jobID:(\d+)/i)?.[1],
      title: cleanHtml(tag(item, "title") ?? ""),
      description: cleanText(tag(item, "description")),
      publishedAt: toIsoDate(tag(item, "pubDate")),
    });
    if (parsed.success) items.push(parsed.data);
  }
  if (items.length === 0 && /<item>/i.test(xml)) {
    throw new Error("Varbi returnerade ett oväntat annonsformat.");
  }
  return items;
}

/**
 * Fälten i annonsens faktaruta (`<tr class="quick-info-…">`). Kontaktpersoner
 * finns i samma ruta men läses inte.
 */
export function parseVarbiDetails(html: string): VarbiDetails {
  const field = (name: string) => {
    const match = html.match(
      new RegExp(
        `<tr[^>]*class="[^"]*quick-info-${name}(?:\\s[^"]*)?"[^>]*>[\\s\\S]*?<td[^>]*>([\\s\\S]*?)</td>`,
        "i",
      ),
    );
    const value = match?.[1] ? cleanHtml(match[1]) : "";
    return value || null;
  };
  const employment = [field("type-of-employment"), field("hours")]
    .filter(Boolean)
    .join(", ");
  const ends = field("ends");
  return varbiDetailsSchema.parse({
    town: field("town"),
    county: field("county"),
    employmentType: employment || null,
    expiresAt: ends && /^\d{4}-\d{2}-\d{2}$/.test(ends) ? ends : null,
  });
}

function jobUrl(employer: VarbiEmployer, jobId: string) {
  return `https://${employer.customer}.varbi.com/se/what:job/jobID:${jobId}/`;
}

function tag(xml: string, name: string) {
  const match = xml.match(
    new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"),
  );
  if (!match?.[1]) return null;
  return match[1].replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, "$1").trim();
}

function cleanText(value: string | null) {
  if (!value) return null;
  const text = decodeHtml(value.replace(/<[^>]*>/g, " "))
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n\n")
    .trim();
  return text || null;
}

function toIsoDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

async function fetchText(url: string, sourceName: string) {
  const response = await fetch(url, {
    headers: {
      Accept: "text/html, application/rss+xml",
      "User-Agent": "Jobbsamlaren/1.0 (+https://www.jobbsamlaren.se)",
    },
    redirect: "follow",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error(`${sourceName} svarade med status ${response.status}.`);
  }
  return response.text();
}
