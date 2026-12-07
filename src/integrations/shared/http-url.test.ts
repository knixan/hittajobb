import { describe, expect, it } from "vitest";

import { httpUrlSchema } from "./http-url";

describe("annonslänkar från källorna", () => {
  it.each(["https://jobb.example.se/annons/1", "http://example.se/jobb?id=2"])(
    "godkänner %s",
    (url) => {
      expect(httpUrlSchema.safeParse(url).success).toBe(true);
    },
  );

  it.each([
    "javascript:alert(1)",
    "JavaScript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "ftp://example.se/fil",
    "vbscript:msgbox",
    "inte en länk",
  ])("avvisar %s", (url) => {
    expect(httpUrlSchema.safeParse(url).success).toBe(false);
  });
});
