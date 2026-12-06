import "server-only";

import {
  searchPlatsbanken,
  type PlatsbankenHit,
} from "@/integrations/platsbanken/client";
import { mapWithConcurrency } from "@/integrations/shared/concurrency";
import {
  syncScrapedSourceForProfile,
  type ScrapedJobHit,
} from "@/integrations/shared/scraped-sync";

const PLATSBANKEN_SOURCE = {
  slug: "platsbanken",
  name: "Platsbanken",
  baseUrl: "https://arbetsformedlingen.se/platsbanken/annonser",
  kind: "API" as const,
};

export type PlatsbankenSyncResult = {
  fetched: number;
  saved: number;
};

export function syncPlatsbankenForProfile(
  userId: string,
  profileId: string,
): Promise<PlatsbankenSyncResult> {
  return syncScrapedSourceForProfile({
    userId,
    profileId,
    source: PLATSBANKEN_SOURCE,
    fetchHits: fetchPlatsbankenHits,
    reason: "Hämtad från Platsbanken via profilens roller och plats.",
  });
}

const MAX_SEARCH_TERMS = 10;
const PLATSBANKEN_CONCURRENCY = 4;

/**
 * Söker på roller, inte på nyckelord. Varje fråga till JobTech breddar
 * resultatet, så ett nyckelord som "Git" skulle ge alla Git-jobb på orten.
 * Nyckelorden används i stället för att ranka träffarna. Saknar profilen
 * roller söks på nyckelorden.
 */
export function getSearchQueries(profile: {
  roles: string[];
  keywords: string[];
}) {
  return getSearchTerms(
    profile.roles.length > 0 ? profile.roles : profile.keywords,
  );
}

/** Unika sökord (skiftlägesokänsligt), högst MAX_SEARCH_TERMS stycken. */
export function getSearchTerms(values: string[]): Array<string | undefined> {
  const unique = new Map<string, string>();
  for (const value of values) {
    const term = value.trim();
    const key = term.toLocaleLowerCase("sv-SE");
    if (term && !unique.has(key)) unique.set(key, term);
  }
  const terms = [...unique.values()].slice(0, MAX_SEARCH_TERMS);
  return terms.length > 0 ? terms : [undefined];
}

async function fetchPlatsbankenHits(profile: {
  roles: string[];
  keywords: string[];
  locations: string[];
}): Promise<ScrapedJobHit[]> {
  const locations =
    profile.locations.length > 0 ? profile.locations : [undefined];
  const queries = locations.flatMap((location) =>
    getSearchQueries(profile).map((term) => ({ location, term })),
  );

  // Platser × sökord kan bli 30 anrop. Några åt gången håller "Hämta jobb"
  // inom tidsgränsen utan att belasta JobTech för hårt.
  const results = await mapWithConcurrency(
    queries,
    PLATSBANKEN_CONCURRENCY,
    ({ location, term }) =>
      searchPlatsbanken({ keywords: term ? [term] : [], location }),
  );

  const hitsById = new Map<string, PlatsbankenHit>();
  for (const result of results) {
    for (const hit of result.hits) hitsById.set(hit.id, hit);
  }
  return [...hitsById.values()].map(mapPlatsbankenHit);
}

export function mapPlatsbankenHit(hit: PlatsbankenHit): ScrapedJobHit {
  return {
    id: hit.id,
    url: hit.webpage_url,
    title: hit.headline,
    company:
      hit.employer?.name ?? hit.employer?.workplace ?? "Okänd arbetsgivare",
    location:
      hit.workplace_address?.city ??
      hit.workplace_address?.municipality ??
      hit.workplace_address?.region ??
      null,
    description: hit.description?.text ?? null,
    publishedAt: hit.publication_date ?? null,
    expiresAt: hit.application_deadline ?? null,
    employmentType: hit.employment_type?.label ?? null,
    workplaceType: mapWorkplaceType(hit.workplace_model?.label),
    raw: hit,
  };
}

export function mapWorkplaceType(label: string | null | undefined) {
  const normalized = label?.toLocaleLowerCase("sv-SE") ?? "";
  if (normalized.includes("hybrid")) return "HYBRID" as const;
  if (normalized.includes("distans") || normalized.includes("remote")) {
    return "REMOTE" as const;
  }
  if (normalized.includes("arbetsplats") || normalized.includes("på plats")) {
    return "ONSITE" as const;
  }
  return "UNKNOWN" as const;
}
