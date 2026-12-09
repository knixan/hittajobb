import { describe, expect, it } from "vitest";

import { SITE_URL } from "@/lib/site";

import robots from "./robots";
import sitemap from "./sitemap";

describe("robots.txt", () => {
  const result = robots();
  const rule = Array.isArray(result.rules) ? result.rules[0] : result.rules;

  it("tillåter startsidan för alla sökmotorer", () => {
    expect(rule.userAgent).toBe("*");
    expect(rule.allow).toBe("/");
  });

  it("stänger API:t och de inloggade sidorna", () => {
    expect(rule.disallow).toEqual(
      expect.arrayContaining(["/api/", "/dashboard", "/settings", "/admin"]),
    );
  });

  it("pekar på sitemapen på www-domänen", () => {
    expect(result.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
  });

  it("stänger ingen sida som finns i sitemapen", () => {
    const disallowed = [rule.disallow ?? []].flat();
    for (const { url } of sitemap()) {
      const path = new URL(url).pathname;
      expect(
        disallowed.some((prefix) => path.startsWith(prefix)),
        `${path} är stängd i robots.txt`,
      ).toBe(false);
    }
  });
});
