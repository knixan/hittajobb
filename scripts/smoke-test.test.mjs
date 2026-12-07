import { describe, expect, it, vi } from "vitest";

import { extractImageUrls, runSmokeTest } from "./smoke-test.mjs";

const BASE = "https://forhand.example.se";

const HOME = `<html><head><title>Jobbsamlaren</title>
<link rel="icon" href="/favicon.ico" /></head>
<body><img alt="" src="/_next/image?url=%2Flogo.png&amp;w=96" />
<img alt="Karta" loading="lazy" src="https://cdn.example.se/karta.png" />
<img alt="" src="data:image/gif;base64,R0lGOD" /></body></html>`;

function fakeFetch(responses) {
  return vi.fn(async (url) => {
    const body = responses[url];
    if (body === undefined) return new Response("", { status: 404 });
    return new Response(body, { status: 200 });
  });
}

describe("röktest mot en förhandsversion", () => {
  it("hittar bilder och ikoner men hoppar över data-adresser", () => {
    expect(extractImageUrls(HOME, BASE)).toEqual([
      `${BASE}/_next/image?url=%2Flogo.png&w=96`,
      "https://cdn.example.se/karta.png",
      `${BASE}/favicon.ico`,
    ]);
  });

  it("går igenom när sidorna och bilderna svarar", async () => {
    const fetchImpl = fakeFetch({
      [`${BASE}/`]: HOME,
      [`${BASE}/_next/image?url=%2Flogo.png&w=96`]: "png",
      "https://cdn.example.se/karta.png": "png",
      [`${BASE}/favicon.ico`]: "ico",
      [`${BASE}/sign-in`]: "<h1>Logga in</h1>",
      [`${BASE}/sign-up`]: "<h1>Skapa konto</h1>",
    });

    expect(await runSmokeTest(BASE, { fetchImpl, env: {} })).toEqual([]);
  });

  it("rapporterar en bild som inte laddar", async () => {
    const fetchImpl = fakeFetch({
      [`${BASE}/`]: HOME,
      [`${BASE}/favicon.ico`]: "ico",
      "https://cdn.example.se/karta.png": "png",
      [`${BASE}/sign-in`]: "Logga in",
      [`${BASE}/sign-up`]: "Skapa konto",
    });

    const failures = await runSmokeTest(BASE, { fetchImpl, env: {} });
    expect(failures).toEqual([
      `${BASE}/_next/image?url=%2Flogo.png&w=96 svarade 404`,
    ]);
  });

  it("skickar Vercels bypass-hemlighet när den finns", async () => {
    const fetchImpl = fakeFetch({});
    await runSmokeTest(BASE, {
      fetchImpl,
      env: { VERCEL_AUTOMATION_BYPASS_SECRET: "hemligt" },
    });

    expect(fetchImpl.mock.calls[0][1].headers).toMatchObject({
      "x-vercel-protection-bypass": "hemligt",
    });
  });
});
