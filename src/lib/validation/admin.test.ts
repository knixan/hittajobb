import { describe, expect, it } from "vitest";

import {
  adminUserIdSchema,
  adminUsersSearchSchema,
  banUserSchema,
  deleteUserSchema,
  MAX_BAN_REASON_LENGTH,
  setAdminRoleSchema,
} from "@/lib/validation/admin";

describe("adminens användarsökning", () => {
  it("använder tom sökning och första sidan som standard", () => {
    expect(adminUsersSearchSchema.parse({})).toEqual({ q: "", page: 1 });
  });

  it("trimmar sökningen och läser sidnumret", () => {
    expect(adminUsersSearchSchema.parse({ q: "  anna ", page: "3" })).toEqual({
      q: "anna",
      page: 3,
    });
  });

  it.each(["0", "-2", "abc", "1.5", ["2", "3"]])(
    "ger första sidan för ogiltigt sidnummer %s",
    (page) => {
      expect(adminUsersSearchSchema.parse({ page }).page).toBe(1);
    },
  );

  it("ignorerar en för lång eller upprepad sökning", () => {
    expect(adminUsersSearchSchema.parse({ q: "a".repeat(101) }).q).toBe("");
    expect(adminUsersSearchSchema.parse({ q: ["anna", "bo"] }).q).toBe("");
  });
});

describe("adminåtgärder", () => {
  it("kräver ett användar-id", () => {
    expect(adminUserIdSchema.safeParse({ userId: " " }).success).toBe(false);
    expect(adminUserIdSchema.safeParse({ userId: "user-1" }).success).toBe(
      true,
    );
  });

  it("kräver e-postadressen för att radera", () => {
    const result = deleteUserSchema.safeParse({
      userId: "user-1",
      confirmEmail: "",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(
      "Skriv användarens e-postadress.",
    );
  });

  it("tillåter spärr utan anledning men inte för lång anledning", () => {
    expect(banUserSchema.parse({ userId: "user-1" }).reason).toBe("");
    expect(
      banUserSchema.safeParse({
        userId: "user-1",
        reason: "x".repeat(MAX_BAN_REASON_LENGTH + 1),
      }).success,
    ).toBe(false);
  });

  it("läser admin-valet som sant eller falskt", () => {
    expect(
      setAdminRoleSchema.parse({ userId: "user-1", makeAdmin: "true" })
        .makeAdmin,
    ).toBe(true);
    expect(
      setAdminRoleSchema.parse({ userId: "user-1", makeAdmin: "false" })
        .makeAdmin,
    ).toBe(false);
    expect(
      setAdminRoleSchema.safeParse({ userId: "user-1", makeAdmin: "ja" })
        .success,
    ).toBe(false);
  });
});
