// Röktest mot en driftsatt version, t.ex. en Vercel Preview:
//   node scripts/smoke-test.mjs https://<preview-adress>
//
// Kontrollerar att startsidan och dess bilder laddar och att inloggnings- och
// registreringssidorna svarar. Inloggning och att skapa en sökprofil kräver
// ett testkonto och provas för hand tills vidare (se README).
//
// Är förhandsversionerna lösenordsskyddade (Vercel Deployment Protection)
// skickas VERCEL_AUTOMATION_BYPASS_SECRET med som header.
import { pathToFileURL } from "node:url";

/** Bildadresser från <img src> och <link rel="icon">, som absoluta adresser. */
export function extractImageUrls(html, baseUrl) {
  const urls = new Set();
  const patterns = [
    /<img\b[^>]*?\bsrc="([^"]+)"/gi,
    /<link\b[^>]*?\brel="(?:icon|apple-touch-icon)"[^>]*?\bhref="([^"]+)"/gi,
  ];
  for (const pattern of patterns) {
    for (const match of html.matchAll(pattern)) {
      const src = match[1].replaceAll("&amp;", "&");
      if (src.startsWith("data:")) continue;
      urls.add(new URL(src, baseUrl).href);
    }
  }
  return [...urls];
}

function requestHeaders(env) {
  const headers = { "User-Agent": "Jobbsamlaren-rokttest/1.0" };
  if (env.VERCEL_AUTOMATION_BYPASS_SECRET) {
    headers["x-vercel-protection-bypass"] = env.VERCEL_AUTOMATION_BYPASS_SECRET;
  }
  return headers;
}

/** Kör kontrollerna och returnerar en lista med fel (tom = allt gick bra). */
export async function runSmokeTest(baseUrl, { fetchImpl = fetch, env } = {}) {
  const headers = requestHeaders(env ?? {});
  const failures = [];

  async function check(path, { expectText } = {}) {
    const url = new URL(path, baseUrl).href;
    try {
      const response = await fetchImpl(url, { headers, redirect: "follow" });
      if (!response.ok) {
        failures.push(`${url} svarade ${response.status}`);
        return null;
      }
      const body = await response.text();
      if (expectText && !body.includes(expectText)) {
        failures.push(`${url} saknar texten "${expectText}"`);
      }
      return body;
    } catch (error) {
      failures.push(`${url} gick inte att nå (${error.message})`);
      return null;
    }
  }

  const home = await check("/", { expectText: "Jobbsamlaren" });
  if (home) {
    const images = extractImageUrls(home, baseUrl);
    if (images.length === 0) failures.push("Startsidan har inga bilder");
    for (const image of images) await check(image);
  }
  await check("/sign-in", { expectText: "Logga in" });
  await check("/sign-up");

  return failures;
}

async function main() {
  const baseUrl = process.argv[2];
  if (!baseUrl) {
    console.error("Ange adressen: node scripts/smoke-test.mjs https://...");
    process.exit(2);
  }

  const failures = await runSmokeTest(baseUrl, { env: process.env });
  if (failures.length > 0) {
    console.error("Röktestet misslyckades:");
    for (const failure of failures) console.error(`- ${failure}`);
    process.exit(1);
  }
  console.log(`Röktestet gick igenom för ${baseUrl}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await main();
}
