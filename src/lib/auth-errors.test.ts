import { describe, expect, it } from "vitest";

import { authErrorMessage } from "@/lib/auth-errors";

describe("svenska felmeddelanden vid inloggning", () => {
  it("översätter fel e-post eller lösenord", () => {
    expect(
      authErrorMessage({ code: "INVALID_EMAIL_OR_PASSWORD" }, "sign-in"),
    ).toBe("Fel e-post eller lösenord.");
  });

  it("översätter konto som redan finns, oavsett exakt kod", () => {
    expect(
      authErrorMessage(
        { code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" },
        "sign-up",
      ),
    ).toContain("finns redan ett konto");
  });

  it("säger till vid för många försök", () => {
    expect(authErrorMessage({ status: 429 }, "sign-in")).toContain(
      "För många försök",
    );
  });

  it("visar aldrig okända engelska fel", () => {
    expect(authErrorMessage({ code: "SOMETHING_NEW" }, "sign-up")).toBe(
      "Kontot kunde inte skapas. Försök igen.",
    );
  });
});
