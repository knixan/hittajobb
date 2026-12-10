import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { searchPlatsbanken } from "@/integrations/platsbanken/client";

describe("Platsbanken client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("searches by keywords and location and validates the response", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          total: { value: 1 },
          hits: [
            {
              id: "123",
              webpage_url:
                "https://arbetsformedlingen.se/platsbanken/annonser/123",
              headline: "Frontendutvecklare",
              employer: { name: "Exempel AB" },
              workplace_address: { city: "Stockholm" },
              description: { text: "Bygg bra saker." },
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await searchPlatsbanken({
      keywords: ["React", "TypeScript"],
      location: "Stockholm",
    });

    const requestedUrl = fetchMock.mock.calls[0]?.[0] as URL;
    expect(requestedUrl.searchParams.get("q")).toBe(
      "React TypeScript Stockholm",
    );
    expect(result.hits[0]?.headline).toBe("Frontendutvecklare");
  });

  it("hoppar över en trasig annons i stället för att fälla hela sökningen", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            total: { value: 2 },
            hits: [
              {
                id: "trasig",
                webpage_url: "inte en adress",
                headline: "Trasig annons",
              },
              {
                id: "456",
                webpage_url:
                  "https://arbetsformedlingen.se/platsbanken/annonser/456",
                headline: "Backendutvecklare",
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      ),
    );

    const result = await searchPlatsbanken({ keywords: ["Java"] });

    expect(result.hits.map((hit) => hit.id)).toEqual(["456"]);
  });

  it("kastar fel när svaret inte alls ser ut som en sökning", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ fel: true }), { status: 200 }),
        ),
    );

    await expect(searchPlatsbanken({ keywords: ["Java"] })).rejects.toThrow(
      "Platsbanken returnerade ett oväntat svar.",
    );
  });
});
