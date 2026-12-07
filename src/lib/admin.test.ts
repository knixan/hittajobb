import { admin } from "better-auth/plugins";
import { defaultRoles } from "better-auth/plugins/admin/access";
import { describe, expect, it } from "vitest";

import { DISABLED_ADMIN_PATHS, hasAdminRole } from "@/lib/admin";

const NOT_ADMIN = [
  null,
  undefined,
  "",
  "user",
  "administrator",
  "user,editor",
  // Stavas inte exakt som better-auth kräver.
  "Admin",
  "ADMIN",
  " admin",
  "user, admin",
];
const ADMIN = ["admin", "user,admin", "admin,user"];

/** Som better-auths egen kontroll: får rollen spärra användare? */
function betterAuthAllowsAdminAction(role: string) {
  return role.split(",").some((part) => {
    const definedRole = defaultRoles[part as keyof typeof defaultRoles];
    return definedRole?.authorize({ user: ["ban"] }).success === true;
  });
}

describe("admin-roll", () => {
  it.each(NOT_ADMIN)("är inte admin med rollen %j", (role) => {
    expect(hasAdminRole(role)).toBe(false);
  });

  it.each(ADMIN)("är admin med rollen %j", (role) => {
    expect(hasAdminRole(role)).toBe(true);
  });

  it.each([...NOT_ADMIN, ...ADMIN].filter((role) => typeof role === "string"))(
    "tolkar rollen %j som better-auth",
    (role) => {
      // Annars kan /admin öppnas fast better-auth nekar åtgärderna där.
      expect(hasAdminRole(role)).toBe(betterAuthAllowsAdminAction(role));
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
