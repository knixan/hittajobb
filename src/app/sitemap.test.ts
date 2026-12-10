import { describe, expect, it } from "vitest";

import { SITE_URL } from "@/lib/site";

import sitemap from "./sitemap";

describe("sitemap.xml", () => {
  const urls = sitemap().map((entry) => entry.url);

  it("har startsidan med högst prioritet", () => {
    expect(sitemap()[0]).toMatchObject({ url: SITE_URL, priority: 1 });
  });

  it("har bara adresser på www.jobbsamlaren.se", () => {
    for (const url of urls) {
      expect(url.startsWith(SITE_URL)).toBe(true);
    }
  });

  it("har de publika sidorna men inga inloggade", () => {
    expect(urls).toContain(`${SITE_URL}/sign-up`);
    expect(urls).toContain(`${SITE_URL}/privacy`);
    expect(urls).not.toContain(`${SITE_URL}/dashboard`);
  });

  it("har inte inloggningssidan", () => {
    expect(urls).not.toContain(`${SITE_URL}/sign-in`);
  });

  it("har inga dubbletter", () => {
    expect(new Set(urls).size).toBe(urls.length);
  });
});
