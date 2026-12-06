import { describe, expect, it } from "vitest";

import { cleanHtml, decodeHtml } from "@/integrations/shared/html";

describe("HTML-avkodning", () => {
  it("avkodar svenska bokstäver som namngivna tecken", () => {
    expect(decodeHtml("G&ouml;teborg, &Auml;lvsj&ouml;, Ume&aring;")).toBe(
      "Göteborg, Älvsjö, Umeå",
    );
  });

  it("avkodar dubbelkodad text bara ett steg", () => {
    expect(decodeHtml("&amp;ouml;")).toBe("&ouml;");
  });

  it("lämnar okända namngivna tecken orörda", () => {
    expect(decodeHtml("&okant;")).toBe("&okant;");
  });

  it("tar bort taggar och avkodar i samma steg", () => {
    expect(cleanHtml("<td>J&ouml;nk&ouml;ping</td>")).toBe("Jönköping");
  });
});
