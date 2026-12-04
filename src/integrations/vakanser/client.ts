import "server-only";

import { z } from "zod";

export const vakanserHitSchema = z.object({
  id: z.string().min(1),
  url: z.string().url(),
  title: z.string().min(1),
  company: z.string().min(1),
  location: z.string().nullable(),
  description: z.string().nullable(),
  publishedAt: z.string().nullable(),
});

export type VakanserHit = z.infer<typeof vakanserHitSchema>;

export async function searchVakanser(keywords: string[]) {
  const terms = [...new Set(keywords.map(toTag).filter(Boolean))].slice(0, 6);
  const settled = await Promise.allSettled(
    terms.map(async (term) => {
      const url = new URL(`/tagg/${term}/`, "https://vakanser.se");
      const response = await fetch(url, {
        headers: {
          Accept: "text/html",
          "User-Agent": "HittaJobb/1.0 (jobbsökning)",
        },
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) {
        throw new Error(`Vakanser.se svarade med status ${response.status}.`);
      }
      return parseVakanserListings(await response.text());
    }),
  );

  if (
    settled.length > 0 &&
    settled.every((result) => result.status === "rejected")
  ) {
    throw new Error("Vakanser.se kunde inte hämtas.");
  }

  const hits = settled.flatMap((result) =>
    result.status === "fulfilled" ? result.value : [],
  );
  return { hits: [...new Map(hits.map((hit) => [hit.id, hit])).values()] };
}

export function parseVakanserListings(html: string): VakanserHit[] {
  const rawHits: unknown[] = [];
  const pattern =
    /(?:&#9679;<\/span>\s*)?(20\d{2}-\d{2}-\d{2})\s*-\s*([^<]+)<br\s*\/?>\s*<a[^>]*href=(?:"(\/jobb\/[^"]+)"|'(\/jobb\/[^']+)')[^>]*>([\s\S]*?)<\/a><br\s*\/?>\s*([^,<]+),\s*([^<]+)<br\s*\/?>/gi;

  for (const match of html.matchAll(pattern)) {
    const relativeUrl = decodeHtml(match[3] ?? match[4] ?? "");
    const title = cleanHtml(match[5] ?? "");
    if (!relativeUrl || !title) continue;

    rawHits.push({
      id: relativeUrl.slice("/jobb/".length).replace(/\/$/, ""),
      url: new URL(relativeUrl, "https://vakanser.se").href,
      title,
      company: cleanHtml(match[2] ?? "Okänd arbetsgivare"),
      location: cleanHtml(match[7] ?? "") || null,
      description: cleanHtml(match[6] ?? "") || null,
      publishedAt: match[1] ?? null,
    });
  }

  const parsed = z.array(vakanserHitSchema).safeParse(rawHits);
  if (!parsed.success) {
    throw new Error("Vakanser.se returnerade ett oväntat annonsformat.");
  }
  return parsed.data;
}

function toTag(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "+")
    .replace(/^\+|\+$/g, "");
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
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&#(\d+);/g, (_, code: string) =>
      String.fromCodePoint(Number(code)),
    );
}
