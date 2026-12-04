import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { searchItjobb } from "@/integrations/itjobb/client";

describe("ITjobb client", () => {
  it("constructs the correct search URL", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        `<html><body>
          <a href="/sv/jobb/react-developer-123">
            <h2>React Developer</h2>
            <span class="company">TechCo AB</span>
            <span class="location">Stockholm</span>
          </a>
        </body></html>`,
        { status: 200 },
      ),
    );

    const result = await searchItjobb({
      keywords: ["React", "TypeScript"],
      location: "Stockholm",
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        href: expect.stringContaining("q=React+TypeScript"),
      }),
      expect.any(Object),
    );
    expect(result.hits).toBeInstanceOf(Array);

    fetchSpy.mockRestore();
  });

  it("throws on non-200 response", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response("", { status: 503 }));

    await expect(searchItjobb({ keywords: ["test"] })).rejects.toThrow(
      "ITjobb.se svarade med status 503",
    );

    fetchSpy.mockRestore();
  });
});
