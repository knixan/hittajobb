import "server-only";

import { z } from "zod";

import { httpUrlSchema } from "@/integrations/shared/http-url";

import { cleanHtml } from "@/integrations/shared/html";

const BASE_URL = "https://itjobb.se";

export const itjobbHitSchema = z.object({
  id: z.string().min(1),
  url: httpUrlSchema,
  title: z.string().min(1),
  company: z.string().min(1),
  location: z.string().nullable(),
  description: z.string().nullable(),
  publishedAt: z.string().nullable(),
  expiresAt: z.string().nullable(),
});

export type ItjobbHit = z.infer<typeof itjobbHitSchema>;

export type SearchItjobbOptions = {
  keywords: string[];
  location?: string;
};

const FALLBACK_CATEGORY = "data-it";

/** Högst så många kategorier per sökning, så att antalet anrop hålls nere. */
export const MAX_CATEGORIES = 4;

/**
 * Kategorier på ITjobb.se och orden som leder dit. Svenska ord är ofta
 * sammansatta ("Frontendutvecklare"), så ordgräns krävs bara där ett kort ord
 * annars fångar annat (t.ex. "data" i "databas", "lead" i "leader").
 */
const categoryRules: Array<[RegExp, string]> = [
  [
    /\bfront-?end|\breact|\bangular|\bvue\b|\bwebb?\b|webbutv|\bwordpress/i,
    "webbutveckling",
  ],
  [
    /\bdevops|\bcloud|\bmoln|\bkubernetes|\bdocker|\bplatt?form/i,
    "devops-processer",
  ],
  [
    /\bdata[ -]?(?:analy|scien|engineer|ingenj|lake|warehouse)|\bmachine learning|\b(?:ml|ai|bi)\b|\banaly/i,
    "data-analys",
  ],
  [/säkerhet|\bsäker|\bsecurity|\bcyber/i, "sakerhet"],
  [/arkitekt|\barchitect/i, "arkitektur"],
  [/\btest|testare|testledare|\bqa\b|\bquality/i, "test"],
  [/\bdesign|\bux\b|\bui\b/i, "design"],
  [
    /\bsupport|\bdrift|\bnätverk|\bnetwork|\bhelpdesk|\bservicedesk/i,
    "drift-support",
  ],
  [
    /chef\b|\bcto\b|\bcio\b|\bhead of\b|\bledning|\b(?:it|engineering|development) manager\b/i,
    "ledning",
  ],
  [
    /\bprodukt|\bprojekt|\bproduct (?:owner|manager)|\bproject manager|verksamhet|\bscrum|\bagil/i,
    "verksamhetsnara-it",
  ],
  [
    /\bback-?end|\bfull-?stack|utveckl|\bdeveloper|\bprogrammer|\bsoftware engineer|\.net\b|\bjava\b|\bc#|\bpython/i,
    "systemutveckling",
  ],
];

/** Alla kategorier som profilens ord leder till, i regelordning. */
export function selectCategories(keywords: string[]) {
  const query = keywords.join(" , ");
  return categoryRules
    .filter(([pattern]) => pattern.test(query))
    .map(([, category]) => category)
    .slice(0, MAX_CATEGORIES);
}

/**
 * Sökvägar att pröva för en ort, i ordning. "Stockholms län" fungerar som det
 * är, men "Örebro kommun" och "Göteborgs stad" finns bara som "orebro" och
 * "goteborg".
 */
export function locationSlugCandidates(location: string) {
  const name = location.trim();
  const withoutSuffix = name.replace(/\s+(?:kommun|stad)$/iu, "").trim();
  const candidates = [name, withoutSuffix];
  if (withoutSuffix !== name && /s$/iu.test(withoutSuffix)) {
    candidates.push(withoutSuffix.slice(0, -1));
  }
  return [...new Set(candidates.map(toSlug).filter(Boolean))];
}

export async function searchItjobb({
  keywords,
  location,
}: SearchItjobbOptions): Promise<{ hits: ItjobbHit[] }> {
  const matchedCategories = selectCategories(keywords);
  const categories =
    matchedCategories.length > 0 ? matchedCategories : [FALLBACK_CATEGORY];

  const hitsById = new Map<string, ItjobbHit>();
  for (const category of categories) {
    for (const hit of await searchCategory(category, location)) {
      hitsById.set(hit.id, hit);
    }
  }
  const hits = [...hitsById.values()];

  // Utan passande kategori hämtas hela Data & IT. Behåll då bara annonser som
  // nämner något av profilens ord, så att t.ex. en vårdprofil inte får IT-jobb.
  return {
    hits:
      matchedCategories.length > 0
        ? hits
        : filterHitsByKeywords(hits, keywords),
  };
}

/**
 * En kategori, med ort om den finns. Är orten okänd för ITjobb.se hämtas hela
 * kategorin, i stället för att ge noll träffar. Träffarna filtreras alltid på
 * orten, eftersom ortsidan också visar utvalda annonser från andra orter.
 */
async function searchCategory(category: string, location?: string) {
  if (!location) {
    return (await fetchListing(`/lediga-jobb/${category}`)) ?? [];
  }

  const candidates = locationSlugCandidates(location);
  let hits: ItjobbHit[] | null = null;
  for (const slug of candidates) {
    hits = await fetchListing(`/lediga-jobb/${category}/${slug}`);
    if (hits) break;
  }
  hits ??= (await fetchListing(`/lediga-jobb/${category}`)) ?? [];

  return hits.filter((hit) => {
    // Utan ort går det inte att avgöra, så annonsen behålls.
    if (!hit.location) return true;
    const hitLocation = toSlug(hit.location);
    return candidates.some((slug) => hitLocation.includes(slug));
  });
}

/** Annonserna på en listningssida, eller null om sidan inte finns. */
async function fetchListing(path: string) {
  const response = await fetch(new URL(path, BASE_URL), requestOptions());
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`ITjobb.se svarade med status ${response.status}.`);
  }
  return parseItjobbListings(await response.text());
}

function parseItjobbListings(html: string): ItjobbHit[] {
  const rawHits: unknown[] = [];
  const jobPattern = /<a[^>]*href="(\/jobb\/[^"?#]+)"[^>]*>([\s\S]*?)<\/a>/gi;

  for (const match of html.matchAll(jobPattern)) {
    const relativeUrl = match[1];
    const cardHtml = match[2];
    if (!relativeUrl || !cardHtml) continue;

    const title = extractText(cardHtml, /<h[23][^>]*>([\s\S]*?)<\/h[23]>/i);
    if (!title) continue;

    const company = extractText(
      cardHtml,
      /class="[^"]*company[^"]*"[^>]*>([\s\S]*?)<\//i,
    );
    const metaItems = [
      ...cardHtml.matchAll(
        /<span[^>]*class="[^"]*meta_item[^"]*"[^>]*>([\s\S]*?)<\/span>/gi,
      ),
    ].map((item) => cleanHtml(item[1] ?? ""));
    const description = extractText(
      cardHtml,
      /class="[^"]*description[^"]*"[^>]*>([\s\S]*?)<\//i,
    );
    const deadline = cleanHtml(cardHtml).match(
      /Ansök senast (\d{4}-\d{2}-\d{2})/i,
    )?.[1];

    rawHits.push({
      id: relativeUrl.slice("/jobb/".length),
      url: `${BASE_URL}${relativeUrl}`,
      title: cleanHtml(title),
      company: company ? cleanHtml(company) : "Okänt företag",
      location:
        metaItems.find((item) => item !== cleanHtml(company ?? "")) ?? null,
      description: description ? cleanHtml(description) : null,
      publishedAt: null,
      // Sista ansökningsdagen gäller hela dagen, svensk tid.
      expiresAt: deadline ? `${deadline}T23:59:59+01:00` : null,
    });
  }

  const validated = z.array(itjobbHitSchema).safeParse(rawHits);
  if (!validated.success) {
    throw new Error("ITjobb.se returnerade ett oväntat annonsformat.");
  }

  return [...new Map(validated.data.map((hit) => [hit.id, hit])).values()];
}

const jobPostingSchema = z.object({
  "@type": z.literal("JobPosting"),
  description: z.string().optional(),
  datePosted: z.string().optional(),
  validThrough: z.string().optional(),
});

/**
 * Kompletterar en träff med annonsens JSON-LD: hela beskrivningen (bättre
 * underlag för filter och AI-rankning), publiceringsdatum och sista dag.
 * Går annonsen inte att läsa används listningens uppgifter.
 */
export async function fetchItjobbDetails(hit: ItjobbHit): Promise<ItjobbHit> {
  try {
    const response = await fetch(hit.url, requestOptions());
    if (!response.ok) return hit;
    const html = await response.text();

    for (const match of html.matchAll(
      /<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi,
    )) {
      let json: unknown;
      try {
        json = JSON.parse(match[1] ?? "");
      } catch {
        continue;
      }
      const posting = jobPostingSchema.safeParse(json);
      if (!posting.success) continue;

      return itjobbHitSchema.parse({
        ...hit,
        description: posting.data.description
          ? cleanHtml(posting.data.description)
          : hit.description,
        publishedAt: validDate(posting.data.datePosted) ?? hit.publishedAt,
        expiresAt: validDate(posting.data.validThrough) ?? hit.expiresAt,
      });
    }
  } catch {
    // Nätverksfel eller timeout: listningens uppgifter räcker.
  }
  return hit;
}

function validDate(value: string | undefined) {
  if (!value) return null;
  return Number.isNaN(new Date(value).getTime()) ? null : value;
}

function filterHitsByKeywords(hits: ItjobbHit[], keywords: string[]) {
  const terms = keywords
    .map((keyword) => keyword.trim().toLocaleLowerCase("sv-SE"))
    .filter(Boolean);
  return hits.filter((hit) => {
    const text = `${hit.title}
${hit.description ?? ""}`.toLocaleLowerCase("sv-SE");
    return terms.some((term) => text.includes(term));
  });
}

function toSlug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function extractText(html: string, pattern: RegExp): string | null {
  return html.match(pattern)?.[1] ?? null;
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
