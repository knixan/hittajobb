import { describe, expect, it } from "vitest";

import { securityHeaders } from "@/lib/security/headers";

const header = (key: string) =>
  securityHeaders.find((item) => item.key === key)?.value;

describe("säkerhetsheaders", () => {
  it("förbjuder att sidorna bäddas in i en annan sajt", () => {
    expect(header("Content-Security-Policy")).toContain(
      "frame-ancestors 'none'",
    );
    expect(header("X-Frame-Options")).toBe("DENY");
  });

  it("stoppar MIME-gissning och begränsar referrer", () => {
    expect(header("X-Content-Type-Options")).toBe("nosniff");
    expect(header("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
  });

  it("begränsar inte skript, så att Next och temaskriptet fungerar", () => {
    expect(header("Content-Security-Policy")).not.toContain("script-src");
    expect(header("Content-Security-Policy")).not.toContain("default-src");
  });

  it("nämner bara funktioner som webbläsarna känner igen", () => {
    expect(header("Permissions-Policy")).toBe(
      "camera=(), microphone=(), geolocation=()",
    );
  });

  it("binder inte underdomäner till HTTPS", () => {
    expect(header("Strict-Transport-Security")).toBe("max-age=63072000");
  });
});
