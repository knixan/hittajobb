import { describe, expect, it } from "vitest";

import { verifyEmailError, withVerifyEmailCallback } from "@/lib/verify-email";

describe("verifieringslänken", () => {
  it("leder till /verify-email och behåller token", () => {
    const link = new URL(
      withVerifyEmailCallback(
        "https://www.jobbsamlaren.se/api/auth/verify-email?token=abc.def&callbackURL=%2F",
      ),
    );

    expect(link.pathname).toBe("/api/auth/verify-email");
    expect(link.searchParams.get("token")).toBe("abc.def");
    expect(link.searchParams.get("callbackURL")).toBe("/verify-email");
  });

  it("lägger till callbackURL när den saknas", () => {
    const link = new URL(
      withVerifyEmailCallback(
        "http://localhost:3000/api/auth/verify-email?token=x",
      ),
    );

    expect(link.searchParams.get("callbackURL")).toBe("/verify-email");
  });
});

describe("fel från verifieringslänken", () => {
  it("är inget fel utan ?error=", () => {
    expect(verifyEmailError(undefined)).toBeNull();
  });

  it("skiljer på utgången och ogiltig länk", () => {
    expect(verifyEmailError("TOKEN_EXPIRED")).toBe("expired");
    expect(verifyEmailError("INVALID_TOKEN")).toBe("invalid");
    expect(verifyEmailError("USER_NOT_FOUND")).toBe("invalid");
  });

  it("tål flera error-parametrar", () => {
    expect(verifyEmailError(["TOKEN_EXPIRED", "x"])).toBe("expired");
  });
});
