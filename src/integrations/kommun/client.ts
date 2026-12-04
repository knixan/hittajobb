import "server-only";

import { createHash } from "node:crypto";
import { z } from "zod";

import {
  MUNICIPAL_SITES,
  type MunicipalSite,
} from "@/integrations/kommun/sites";
import type { ScrapedJobHit } from "@/integrations/shared/scraped-sync";

export const municipalHitSchema = z.object({
  id: z.string().min(1),
  url: z.string().url(),
  title: z.string().min(2),
  company: z.string().min(1),
  location: z.string().min(1),
  description: z.string().nullable(),
  publishedAt: z.string().nullable(),
  raw: z.record(z.string(), z.unknown()),
});

export type MunicipalHit = z.infer<typeof municipalHitSchema>;

type SearchMunicipalJobsOptions = {
  keywords: string[];
  locations: string[];
};

const recruitmentHosts =
  /(?:reachmee\.com|recruit\.visma\.com|varbi\.com|offentligajobb\.se|jobylon\.com)/i;
const jobUrlPattern =
  /(?:jobbid=|rmjob=|assignment(?:view|presentation)|\/annons(?:\.html)?|\/ledigt-jobb|\/lediga-jobb\/[^/?#]+|\/tjanst(?:\.|\/)|\/what:job|\/jobs?\/[^/?#]+)/i;
const ignoredTitles =
  /^(?:lediga jobb|sök jobb|läs mer|logga in|ansök|ansök här|iframe|jobb|jobba hos oss)$/i;

export async function searchMunicipalJobs({
  keywords,
  locations,
}: SearchMunicipalJobsOptions): Promise<{ hits: MunicipalHit[] }> {
  const sites = selectSites(locations);
  const settled = await Promise.allSettled(sites.map(fetchMunicipalSite));
  const hits = settled.flatMap((result) =>
    result.status === "fulfilled" ? result.value : [],
  );

  if (
    settled.length > 0 &&
    settled.every((result) => result.status === "rejected")
  ) {
    throw new Error("Ingen kommunal jobbsida kunde hämtas.");
  }

  const matchingHits = filterByKeywords(hits, keywords);
  return {
    hits: uniqueByUrl(matchingHits.length > 0 ? matchingHits : hits),
  };
}

export function parseMunicipalListings(
  html: string,
  site: MunicipalSite,
  pageUrl = site.url,
): MunicipalHit[] {
  const rawHits: unknown[] = [];
  const anchorPattern =
    /<a\b[^>]*href=(?:"([^"]+)"|'([^']+)')[^>]*>([\s\S]*?)<\/a>/gi;

  for (const match of html.matchAll(anchorPattern)) {
    const href = decodeHtml(match[1] ?? match[2] ?? "");
    const title = cleanHtml(match[3] ?? "");
    if (!href || !title || ignoredTitles.test(title)) continue;

    let url: URL;
    try {
      url = new URL(href, pageUrl);
    } catch {
      continue;
    }

    if (!isJobUrl(url, site, title)) continue;
    const publishedAt = extractNearbyDate(html, match.index ?? 0);

    rawHits.push({
      id: `${site.slug}:${createHash("sha256").update(url.href).digest("hex").slice(0, 24)}`,
      url: url.href,
      title,
      company: site.name,
      location: site.location,
      description: null,
      publishedAt,
      raw: { municipalSite: site.slug, municipalPage: site.url },
    });
  }

  const parsed = z.array(municipalHitSchema).safeParse(rawHits);
  if (!parsed.success) {
    throw new Error(`${site.name} returnerade ett oväntat annonsformat.`);
  }
  return uniqueByUrl(parsed.data);
}

async function fetchMunicipalSite(site: MunicipalSite) {
  const urls = new Set([site.url, ...(site.listingUrls ?? [])]);
  const firstHtml = await fetchHtml(site.url, site.name);
  for (const url of extractRecruitmentUrls(firstHtml, site.url)) urls.add(url);

  const pages = await Promise.allSettled(
    [...urls].slice(0, 5).map(async (url) => ({
      url,
      html: url === site.url ? firstHtml : await fetchHtml(url, site.name),
    })),
  );

  return uniqueByUrl(
    pages.flatMap((page) =>
      page.status === "fulfilled"
        ? parseMunicipalListings(page.value.html, site, page.value.url)
        : [],
    ),
  );
}

async function fetchHtml(url: string, sourceName: string) {
  const response = await fetch(url, {
    headers: {
      Accept: "text/html",
      "User-Agent": "HittaJobb/1.0 (kommunal jobbsökning)",
    },
    redirect: "follow",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error(`${sourceName} svarade med status ${response.status}.`);
  }
  return response.text();
}

function extractRecruitmentUrls(html: string, pageUrl: string) {
  const urls = new Set<string>();
  const targetPattern =
    /<(?:a|iframe)\b[^>]*(?:href|src)=(?:"([^"]+)"|'([^']+)')[^>]*>/gi;
  for (const match of html.matchAll(targetPattern)) {
    const href = decodeHtml(match[1] ?? match[2] ?? "");
    try {
      const url = new URL(href, pageUrl);
      if (
        recruitmentHosts.test(url.hostname) ||
        /lediga-jobb---(?:nya|tidigare)-rekryteringsverktyget/i.test(
          url.pathname,
        )
      ) {
        urls.add(url.href);
      }
    } catch {
      // Ignore malformed third-party links from source pages.
    }
  }
  return [...urls];
}

function isJobUrl(url: URL, site: MunicipalSite, title: string) {
  if (title.length < 5 || url.href === site.url) return false;
  if (jobUrlPattern.test(`${url.pathname}${url.search}`)) return true;
  return (
    recruitmentHosts.test(url.hostname) &&
    !/(?:profile|login|logon|customerjs)/i.test(url.href)
  );
}

function selectSites(locations: string[]) {
  const normalized = locations.map(normalize);
  const selected = MUNICIPAL_SITES.filter((site) =>
    [site.location, ...site.regions].some((place) =>
      normalized.some(
        (location) =>
          location.includes(normalize(place)) ||
          normalize(place).includes(location),
      ),
    ),
  );
  return selected.length > 0 ? selected : MUNICIPAL_SITES;
}

function filterByKeywords(hits: MunicipalHit[], keywords: string[]) {
  const terms = keywords
    .flatMap((keyword) => normalize(keyword).split(/\s+/))
    .filter((term) => term.length >= 3);
  if (terms.length === 0) return hits;
  return hits.filter((hit) =>
    terms.some((term) => normalize(hit.title).includes(term)),
  );
}

function extractNearbyDate(html: string, index: number) {
  const nearby = cleanHtml(html.slice(Math.max(0, index - 250), index + 500));
  return nearby.match(/\b(20\d{2}-\d{2}-\d{2})\b/)?.[1] ?? null;
}

function uniqueByUrl<T extends { url: string }>(hits: T[]) {
  return [...new Map(hits.map((hit) => [hit.url, hit])).values()];
}

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("sv-SE")
    .trim();
}

function cleanHtml(value: string) {
  return decodeHtml(value.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function decodeHtml(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;|&#34;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&#(\d+);/g, (_, code: string) =>
      String.fromCodePoint(Number(code)),
    );
}

export type { ScrapedJobHit };
