import { admin } from "better-auth/plugins";
import { describe, expect, it } from "vitest";

import { DISABLED_ADMIN_PATHS, hasAdminRole } from "@/lib/admin";

describe("admin-roll", () => {
  it.each([null, undefined, "", "user", "administrator", "user,editor"])(
    "är inte admin med rollen %s",
    (role) => {
      expect(hasAdminRole(role)).toBe(false);
    },
  );

  it.each(["admin", " Admin ", "user,admin", "user, admin"])(
    "är admin med rollen %s",
    (role) => {
      expect(hasAdminRole(role)).toBe(true);
    },
  );
});

describe("avstängda admin-routes", () => {
  it("stänger varje HTTP-route i better-auths admin-plugin", () => {
    // Faller om en uppgradering av better-auth lägger till en ny admin-route,
    // t.ex. en ny väg till impersonering.
    const paths = Object.values(admin().endpoints).map(
      (endpoint) => endpoint.path,
    );
    expect([...DISABLED_ADMIN_PATHS].sort()).toEqual([...paths].sort());
  });
});
