import { describe, expect, it } from "vitest";

import { authRateLimitRules } from "./auth-rate-limit";

describe("spärrar för inloggning och konto", () => {
  it("släpper igenom högst fem inloggningsförsök per minut", () => {
    expect(authRateLimitRules["/sign-in/email"]).toEqual({
      window: 60,
      max: 5,
    });
  });

  it("är strängare än better-auths standard (3 per 10 sekunder) för alla regler", () => {
    for (const rule of Object.values(authRateLimitRules)) {
      expect(rule.max / rule.window).toBeLessThan(3 / 10);
    }
  });

  it.each([
    "/sign-in/email",
    "/sign-up/email",
    "/request-password-reset",
    "/send-verification-email",
    "/reset-password",
    "/change-password",
    "/delete-user",
  ])("har en egen regel för %s", (path) => {
    expect(authRateLimitRules).toHaveProperty([path]);
  });
});
