import { describe, expect, it } from "vitest";

import {
  deleteAccountEmail,
  escapeHtml,
  resetPasswordEmail,
  verifyEmailEmail,
} from "@/lib/email/templates";

describe("e-postmallar", () => {
  const url =
    "https://www.jobbsamlaren.se/api/auth/reset-password/abc?callbackURL=%2Freset-password&x=1";

  it("escapar namnet så att HTML inte kan smugglas in", () => {
    const email = resetPasswordEmail('<script>alert("x")</script>', url);

    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;");
  });

  it("har länken i både HTML och text", () => {
    const email = resetPasswordEmail("Anna", url);

    expect(email.html).toContain(escapeHtml(url));
    expect(email.text).toContain(url);
    expect(email.subject).toContain("Återställ");
  });

  it("förklarar vad som raderas i raderingsmejlet", () => {
    const email = deleteAccountEmail("Anna", url);

    expect(email.subject).toContain("raderas");
    expect(email.text).toContain("sökprofiler");
    expect(email.text).toContain(url);
  });

  it("har länken och giltighetstiden i verifieringsmejlet", () => {
    const email = verifyEmailEmail("Anna", url);

    expect(email.subject).toContain("Bekräfta");
    expect(email.html).toContain(escapeHtml(url));
    expect(email.text).toContain(url);
    expect(email.text).toContain("24 timmar");
  });

  it("escapar namnet i verifieringsmejlet", () => {
    const email = verifyEmailEmail("<img src=x>", url);

    expect(email.html).not.toContain("<img src=x>");
    expect(email.html).toContain("&lt;img src=x&gt;");
  });
});
