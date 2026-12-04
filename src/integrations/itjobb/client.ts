import "server-only";

import { z } from "zod";

const BASE_URL = "https://itjobb.se";

export const itjobbHitSchema = z.object({
  id: z.string(),
  url: z.string().url(),
  title: z.string(),
  company: z.string(),
  location: z.string().nullable(),
  description: z.string().nullable(),
  publishedAt: z.string().nullable(),
});

export type ItjobbHit = z.infer<typeof itjobbHitSchema>;

export type SearchItjobbOptions = {
  keywords: string[];
  location?: string;
};

export async function searchItjobb({
  keywords,
  location,
}: SearchItjobbOptions): Promise<{ hits: ItjobbHit[] }> {
  const query = keywords.join(" ");
  const url = new URL("/sv/jobb", BASE_URL);
  url.searchParams.set("q", query);
  if (location) {
    url.searchParams.set("l", location);
  }

  const response = await fetch(url, {
    headers: {
      Accept: "text/html",
      "User-Agent": "HittaJobb/1.0 (jobbsökning)",
    },
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    throw new Error(`ITjobb.se svarade med status ${response.status}.`);
  }

  const html = await response.text();
  return { hits: parseItjobbListings(html) };
}

function parseItjobbListings(html: string): ItjobbHit[] {
  const hits: ItjobbHit[] = [];

  // Parse job listing cards from the HTML
  // ITjobb.se uses structured HTML with job cards containing links and metadata
  const jobPattern = /<a[^>]*href="(\/sv\/jobb\/[^"]+)"[^>]*>[\s\S]*?<\/a>/gi;
  const matches = html.matchAll(jobPattern);

  for (const match of matches) {
    const cardHtml = match[0];
    const relativeUrl = match[1];
    if (!relativeUrl) continue;

    const title = extractText(cardHtml, /<h[23][^>]*>([\s\S]*?)<\/h[23]>/i);
    const company = extractText(
      cardHtml,
      /class="[^"]*company[^"]*"[^>]*>([\s\S]*?)<\//i,
    );
    const location = extractText(
      cardHtml,
      /class="[^"]*location[^"]*"[^>]*>([\s\S]*?)<\//i,
    );

    if (!title) continue;

    // Generate a stable ID from the URL path
    const id = relativeUrl.replace(/^\/sv\/jobb\//, "").replace(/\//g, "-");

    hits.push({
      id,
      url: `${BASE_URL}${relativeUrl}`,
      title: cleanHtml(title),
      company: company ? cleanHtml(company) : "Okänt företag",
      location: location ? cleanHtml(location) : null,
      description: null, // Fetched on detail page if needed
      publishedAt: null,
    });
  }

  return hits;
}

function extractText(html: string, pattern: RegExp): string | null {
  const match = html.match(pattern);
  return match?.[1] ?? null;
}

function cleanHtml(text: string): string {
  return text
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}
