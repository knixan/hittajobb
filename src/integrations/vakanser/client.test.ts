import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { parseVakanserListings } from "@/integrations/vakanser/client";

describe("Vakanser client", () => {
  it("parses search result rows", () => {
    const html = `<span style="color: green;">&#9679;</span> 2026-12-02 - Agile Resources AB<br/>
      <a href="/jobb/fullstackutvecklare+-+react+typescript+och+python/">
        Fullstackutvecklare - React, TypeScript och Python
      </a><br/> Datajobb, Malmö<br/>`;

    expect(parseVakanserListings(html)).toEqual([
      {
        id: "fullstackutvecklare+-+react+typescript+och+python",
        url: "https://vakanser.se/jobb/fullstackutvecklare+-+react+typescript+och+python/",
        title: "Fullstackutvecklare - React, TypeScript och Python",
        company: "Agile Resources AB",
        location: "Malmö",
        description: "Datajobb",
        publishedAt: "2026-12-02",
      },
    ]);
  });
});
