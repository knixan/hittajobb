import "server-only";

import { createHash } from "node:crypto";
import { z } from "zod";

import {
  MUNICIPAL_SITES,
  type MunicipalSite,
} from "@/integrations/kommun/sites";
import { countiesForPlace } from "@/integrations/shared/counties";
import { cleanHtml, decodeHtml } from "@/integrations/shared/html";
import { httpUrlSchema } from "@/integrations/shared/http-url";
import { includesWordForm } from "@/integrations/shared/term-matching";
import type { ScrapedJobHit } from "@/integrations/shared/scraped-sync";

export const municipalHitSchema = z.object({
  id: z.string().min(1),
  url: httpUrlSchema,
  title: z.string().min(2),
  company: z.string().min(1),
  location: z.string().min(1),
  description: z.string().nullable(),
  publishedAt: z.string().nullable(),
  expiresAt: z.string().nullable().optional(),
});

export type MunicipalHit = z.infer<typeof municipalHitSchema>;

type SearchMunicipalJobsOptions = {
  keywords: string[];
  locations: string[];
};

/** Rekryteringssystem vars sidor en kommunsida får länka vidare till. */
const RECRUITMENT_DOMAINS = [
  "reachmee.com",
  "recruit.visma.com",
  "varbi.com",
  "offentligajobb.se",
  "jobylon.com",
];
const ignoredTitles =
  /^(?:lediga jobb|sök jobb|läs mer|logga in|ansök|ansök här|iframe|jobb|jobba hos oss|dela på .+|skriv ut|gör ansökan|tipsa en vän|sortera efter .+|offentliga jobb|utökad sökning|lista jobb per .+|om offentliga jobb|support|boka annons|att skapa annons|favoritmärkta jobb|bevakningar|cv-guide|personligt brev|anställningsintervjun|att söka jobb|löneförhandling|arbetsskador|skapa användarkonto!?|vad är delningsknappar\??|om cookies|hjälp\/kontakta oss)$/i;

export async function searchMunicipalJobs({
  keywords,
  locations,
}: SearchMunicipalJobsOptions): Promise<{
  hits: MunicipalHit[];
  /** Falskt om någon kommunsida eller listningssida inte gick att hämta. */
  complete: boolean;
}> {
  const sites = selectSites(locations);
  const settled = await Promise.allSettled(sites.map(fetchMunicipalSite));
  const hits = settled.flatMap((result) =>
    result.status === "fulfilled" ? result.value.hits : [],
  );
  const complete = settled.every(
    (result) => result.status === "fulfilled" && result.value.complete,
  );

  if (
    settled.length > 0 &&
    settled.every((result) => result.status === "rejected")
  ) {
    throw new Error("Ingen kommunal jobbsida kunde hämtas.");
  }

  return {
    hits: uniqueByUrl(filterMunicipalHitsByKeywords(hits, keywords)),
    complete,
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
    });
  }

  rawHits.push(...embeddedVismaAssignments(html, site));

  const parsed = z.array(municipalHitSchema).safeParse(rawHits);
  if (!parsed.success) {
    throw new Error(`${site.name} returnerade ett oväntat annonsformat.`);
  }
  return uniqueByUrl(parsed.data);
}

/**
 * Sitevisions Visma Recruit-modul (t.ex. Luleå) skriver ut annonserna som JSON
 * i sidan i stället för som länkar: {"id":…,"url":"https://recruit.visma.com/…",
 * "applicationEndDate":"2026-12-13","title":"…"}.
 */
function embeddedVismaAssignments(html: string, site: MunicipalSite) {
  const pattern =
    /\{"id":\d+,"url":"(https:\/\/recruit\.visma\.com\/[^"]+)","applicationEndDate":"(\d{4}-\d{2}-\d{2})?","title":"((?:[^"\\]|\\.)+)"/g;
  return [...html.matchAll(pattern)].map((match) => {
    const url = match[1]!;
    const title = decodeHtml(JSON.parse(`"${match[3]}"`) as string).trim();
    return {
      id: `${site.slug}:${createHash("sha256").update(url).digest("hex").slice(0, 24)}`,
      url,
      title,
      company: site.name,
      location: site.location,
      description: null,
      publishedAt: null,
      // Sista ansökningsdag: annonsen räknas som utgången dagen efter.
      expiresAt: match[2] ? `${match[2]}T23:59:59+01:00` : null,
    };
  });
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

  return {
    hits: uniqueByUrl(
      pages.flatMap((page) =>
        page.status === "fulfilled"
          ? parseMunicipalListings(page.value.html, site, page.value.url)
          : [],
      ),
    ),
    complete: pages.every((page) => page.status === "fulfilled"),
  };
}

async function fetchHtml(url: string, sourceName: string) {
  const response = await fetch(url, {
    headers: {
      Accept: "text/html",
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

/**
 * Listsidor att hämta utöver kommunens jobbsida: sidor hos kända
 * rekryteringssystem och kommunens egna sidor om rekryteringsverktyget. Andra
 * domäner följs aldrig, så att en ändrad eller kapad sida inte kan få servern
 * att hämta godtyckliga adresser.
 */
function extractRecruitmentUrls(html: string, pageUrl: string) {
  const urls = new Set<string>();
  const siteHost = new URL(pageUrl).hostname.toLocaleLowerCase("sv-SE");
  const targetPattern =
    /<(?:a|iframe)\b[^>]*(?:href|src)=(?:"([^"]+)"|'([^']+)')[^>]*>/gi;
  for (const match of html.matchAll(targetPattern)) {
    const href = decodeHtml(match[1] ?? match[2] ?? "");
    let url: URL;
    try {
      url = new URL(href, pageUrl);
    } catch {
      // Trasiga länkar på källsidan hoppas över.
      continue;
    }
    if (!["http:", "https:"].includes(url.protocol)) continue;

    const host = url.hostname.toLocaleLowerCase("sv-SE");
    if (
      RECRUITMENT_DOMAINS.some((domain) => matchesHost(host, domain)) ||
      (host === siteHost &&
        /lediga-jobb---(?:nya|tidigare)-rekryteringsverktyget/i.test(
          url.pathname,
        ))
    ) {
      urls.add(url.href);
    }
  }
  return [...urls];
}

function isJobUrl(url: URL, site: MunicipalSite, title: string) {
  if (
    title.length < 5 ||
    url.href === site.url ||
    !["http:", "https:"].includes(url.protocol)
  ) {
    return false;
  }

  const host = url.hostname.toLocaleLowerCase("sv-SE");
  const path = url.pathname.toLocaleLowerCase("sv-SE");

  if (matchesHost(host, "offentligajobb.se")) {
    return (
      path === "/public/assignmentview.aspx" &&
      Boolean(url.searchParams.get("RemoteId"))
    );
  }
  if (matchesHost(host, "recruit.visma.com")) {
    return (
      /\/assignment(?:view|presentation)\.aspx$/i.test(path) &&
      Boolean(
        url.searchParams.get("guid") ??
        url.searchParams.get("guidAssignment") ??
        url.searchParams.get("assignmentId"),
      )
    );
  }
  if (matchesHost(host, "varbi.com")) {
    return /\/what:job\/jobid:\d+/i.test(path);
  }
  if (matchesHost(host, "jobylon.com")) {
    return /^\/jobs\/\d+-[^/]+\/?$/i.test(path);
  }
  if (matchesHost(host, "reachmee.com")) {
    return Boolean(
      url.searchParams.get("jobbid") ?? url.searchParams.get("rmjob"),
    );
  }

  if (host !== new URL(site.url).hostname.toLocaleLowerCase("sv-SE")) {
    return false;
  }

  // Sajter vars jobbsida också länkar till informationssidor under samma
  // sökväg har ett eget mönster för annonsernas adresser.
  if ("jobUrlPattern" in site && site.jobUrlPattern) {
    return site.jobUrlPattern.test(url.pathname + url.search);
  }

  const rmJob = url.searchParams.get("rmjob");
  if (url.searchParams.get("rmpage") === "job") {
    return Boolean(rmJob && /^\d+$/.test(rmJob));
  }

  return /(?:\/annons(?:\.html)?|\/ledigt-jobb|\/lediga-jobb\/[^/?#]+|\/tjanst(?:\.|\/)|\/jobs?\/\d+-[^/?#]+)/i.test(
    path,
  );
}

function matchesHost(host: string, domain: string) {
  return host === domain || host.endsWith(`.${domain}`);
}

function selectSites(locations: string[]) {
  const normalized = locations.map(normalize);
  const selected = MUNICIPAL_SITES.filter((site: MunicipalSite) =>
    site.kind === "REGION" && site.county
      ? // En region väljs för alla orter i länet, som regionerna på Varbi.
        locations.some((location) =>
          countiesForPlace(location).includes(site.county!),
        )
      : [site.location, ...site.regions].some((place) =>
          normalized.some(
            (location) =>
              location.includes(normalize(place)) ||
              normalize(place).includes(location),
          ),
        ),
  );
  // Ingen gissning: en ort som inte finns i listan ska ge noll kommunjobb,
  // inte jobb från alla kommuner.
  return selected;
}

export function filterMunicipalHitsByKeywords(
  hits: MunicipalHit[],
  keywords: string[],
) {
  const terms = keywords
    .flatMap((keyword) => normalize(keyword).split(/\s+/))
    .filter((term) => term.length >= 3);
  if (terms.length === 0) return hits;
  return hits.filter((hit) =>
    terms.some((term) => includesWordForm(normalize(hit.title), term)),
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

export type { ScrapedJobHit };
