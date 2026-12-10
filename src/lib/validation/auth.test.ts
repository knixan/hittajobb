import { describe, expect, it } from "vitest";

import {
  MAX_USER_NAME_LENGTH,
  signUpSchema,
  validateNewUser,
} from "@/lib/validation/auth";

const giltigRegistrering = {
  name: "Anna Svensson",
  email: "anna@example.com",
  password: "hemligt123",
  confirmPassword: "hemligt123",
};

describe("validateNewUser (servern, vid registrering)", () => {
  it("godkänner ett vanligt namn", () => {
    expect(validateNewUser({ name: "Anna-Karin Öberg" })).toBeUndefined();
    expect(validateNewUser({ name: "J. Doe" })).toBeUndefined();
  });

  it("nekar ett namn som saknas eller är för kort", () => {
    expect(validateNewUser({})).toEqual({ error: "INVALID_NAME" });
    expect(validateNewUser({ name: " A " })).toEqual({ error: "INVALID_NAME" });
  });

  it("nekar ett för långt namn", () => {
    expect(
      validateNewUser({ name: "A".repeat(MAX_USER_NAME_LENGTH + 1) }),
    ).toEqual({ error: "INVALID_NAME" });
  });

  it("nekar webbadresser och e-postadresser i namnet", () => {
    for (const name of [
      "Logga in på https://falsk.example",
      "Se www.falsk.example",
      "Ring oss på falsk-bank.se",
      "Skriv till kontakt@falsk.example",
    ]) {
      expect(validateNewUser({ name })).toEqual({ error: "INVALID_NAME" });
    }
  });
});

describe("signUpSchema (samma namnregler i formuläret)", () => {
  it("godkänner en giltig registrering", () => {
    expect(signUpSchema.safeParse(giltigRegistrering).success).toBe(true);
  });

  it("nekar en webbadress i namnet med ett svenskt meddelande", () => {
    const result = signUpSchema.safeParse({
      ...giltigRegistrering,
      name: "Besök falsk-bank.se nu",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(
      "Namnet får inte innehålla webbadresser eller e-postadresser.",
    );
  });
});
