import "server-only";

import { z } from "zod";

import { cleanHtml } from "@/integrations/shared/html";

const BASE_URL = "https://itjobb.se";

export const itjobbHitSchema = z.object({
  id: z.string().min(1),
  url: z.string().url(),
  title: z.string().min(1),
  company: z.string().min(1),
  location: z.string().nullable(),
  description: z.string().nullable(),
  publishedAt: z.string().nullable(),
});

export type ItjobbHit = z.infer<typeof itjobbHitSchema>;

export type SearchItjobbOptions = {
  keywords: string[];
  location?: string;
};

const FALLBACK_CATEGORY = "data-it";

const categoryRules: Array<[RegExp, string]> = [
  [/frontend|react|angular|vue|webb|wordpress/i, "webbutveckling"],
  [/devops|cloud|moln|kubernetes|docker|plattform/i, "devops-processer"],
  [/data|machine learning|\bml\b|\bai\b|analys/i, "data-analys"],
  [/säker|security|cyber/i, "sakerhet"],
  [/arkitekt|architect/i, "arkitektur"],
  [/test|\bqa\b|quality/i, "test"],
  [/design|\bux\b|\bui\b/i, "design"],
  [/support|drift|nätverk|network/i, "drift-support"],
  [/chef|manager|ledning|lead/i, "ledning"],
  [/produkt|projekt|verksamhet|scrum|agil/i, "verksamhetsnara-it"],
  [/backend|fullstack|utveckl|developer|programmer/i, "systemutveckling"],
];

export async function searchItjobb({
  keywords,
  location,
}: SearchItjobbOptions): Promise<{ hits: ItjobbHit[] }> {
  const matchedCategory = selectCategory(keywords);
  const pathParts = ["lediga-jobb", matchedCategory ?? FALLBACK_CATEGORY];
  if (location) pathParts.push(toSlug(location));

  const url = new URL(`/${pathParts.join("/")}`, BASE_URL);
  const response = await fetch(url, {
    headers: {
      Accept: "text/html",
      "User-Agent": "HittaJobb/1.0 (jobbsökning)",
    },
    signal: AbortSignal.timeout(15_000),
  });

  if (response.status === 404) {
    return { hits: [] };
  }
  if (!response.ok) {
    throw new Error(`ITjobb.se svarade med status ${response.status}.`);
  }

  const html = await response.text();
  const hits = parseItjobbListings(html);
  // Utan passande kategori hämtas hela Data & IT. Behåll då bara annonser som
  // nämner något av profilens ord, så att t.ex. en vårdprofil inte får IT-jobb.
  return {
    hits: matchedCategory ? hits : filterHitsByKeywords(hits, keywords),
  };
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

    rawHits.push({
      id: relativeUrl.slice("/jobb/".length),
      url: `${BASE_URL}${relativeUrl}`,
      title: cleanHtml(title),
      company: company ? cleanHtml(company) : "Okänt företag",
      location:
        metaItems.find((item) => item !== cleanHtml(company ?? "")) ?? null,
      description: description ? cleanHtml(description) : null,
      publishedAt: null,
    });
  }

  const validated = z.array(itjobbHitSchema).safeParse(rawHits);
  if (!validated.success) {
    throw new Error("ITjobb.se returnerade ett oväntat annonsformat.");
  }

  return [...new Map(validated.data.map((hit) => [hit.id, hit])).values()];
}

function selectCategory(keywords: string[]) {
  const query = keywords.join(" ");
  return categoryRules.find(([pattern]) => pattern.test(query))?.[1] ?? null;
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
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function extractText(html: string, pattern: RegExp): string | null {
  return html.match(pattern)?.[1] ?? null;
}
