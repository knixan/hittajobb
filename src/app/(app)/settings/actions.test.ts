import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  consumeUserRateLimit: vi.fn(),
  changePassword: vi.fn(),
  revokeOtherSessions: vi.fn(),
  deleteUser: vi.fn(),
  revalidatePath: vi.fn(),
  redirect: vi.fn(),
  saveGeminiCredential: vi.fn(),
  validateGeminiApiKey: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("better-auth/api", () => ({ isAPIError: () => false }));
vi.mock("@/lib/auth", () => ({
  auth: {
    api: {
      changePassword: mocks.changePassword,
      revokeOtherSessions: mocks.revokeOtherSessions,
      deleteUser: mocks.deleteUser,
    },
  },
}));
vi.mock("@/lib/env", () => ({ isEmailConfigured: () => false }));
vi.mock("@/lib/session", () => ({
  requireCurrentUserForMutation: mocks.requireUser,
}));
vi.mock("@/data/user-rate-limit", () => ({
  consumeUserRateLimit: mocks.consumeUserRateLimit,
}));
vi.mock("@/data/gemini-credentials", () => ({
  deleteGeminiCredential: vi.fn(),
  saveGeminiCredential: mocks.saveGeminiCredential,
  validateGeminiApiKey: mocks.validateGeminiApiKey,
}));

import {
  changePasswordAction,
  deleteAccountAction,
  saveGeminiKeyAction,
} from "@/app/(app)/settings/actions";
import {
  authRateLimitRules,
  GEMINI_KEY_SAVE_LIMIT,
} from "@/lib/auth-rate-limit";

const idle = { status: "idle" as const, message: "" };

function passwordForm() {
  const formData = new FormData();
  formData.set("currentPassword", "gammalt-losenord-123");
  formData.set("newPassword", "nytt-losenord-456789");
  formData.set("confirmPassword", "nytt-losenord-456789");
  return formData;
}

function deleteForm() {
  const formData = new FormData();
  formData.set("password", "mitt-losenord-123");
  return formData;
}

describe("spärr mot lösenordsgissning i inställningarna", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({ id: "anvandare-1" });
    mocks.consumeUserRateLimit.mockResolvedValue({ status: "ok" });
  });

  it("räknar lösenordsbytet per användare med better-auths regel", async () => {
    await changePasswordAction(idle, passwordForm());

    expect(mocks.consumeUserRateLimit).toHaveBeenCalledWith(
      "change-password",
      "anvandare-1",
      authRateLimitRules["/change-password"],
    );
    expect(mocks.changePassword).toHaveBeenCalled();
  });

  it("byter inte lösenord när spärren slagit till", async () => {
    mocks.consumeUserRateLimit.mockResolvedValue({
      status: "limited",
      retryInMinutes: 8,
    });

    const result = await changePasswordAction(idle, passwordForm());

    expect(result).toEqual({
      status: "error",
      message: "För många försök. Vänta en stund och försök igen.",
    });
    expect(mocks.changePassword).not.toHaveBeenCalled();
  });

  it("raderar inte kontot när spärren slagit till", async () => {
    mocks.consumeUserRateLimit.mockResolvedValue({
      status: "limited",
      retryInMinutes: 8,
    });

    const result = await deleteAccountAction(idle, deleteForm());

    expect(mocks.consumeUserRateLimit).toHaveBeenCalledWith(
      "delete-user",
      "anvandare-1",
      authRateLimitRules["/delete-user"],
    );
    expect(result.status).toBe("error");
    expect(result.message).toContain("För många försök");
    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });

  it("räknar inte ett ogiltigt formulär", async () => {
    const formData = passwordForm();
    formData.set("confirmPassword", "annat");

    await changePasswordAction(idle, formData);

    expect(mocks.consumeUserRateLimit).not.toHaveBeenCalled();
  });
});

describe("spärr när en Gemini-nyckel sparas", () => {
  function keyForm() {
    const formData = new FormData();
    formData.set("apiKey", "AIzaTestnyckel1234567890abcdef");
    return formData;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({ id: "anvandare-1" });
    mocks.consumeUserRateLimit.mockResolvedValue({ status: "ok" });
  });

  it("räknar varje försök per användare", async () => {
    const result = await saveGeminiKeyAction(idle, keyForm());

    expect(mocks.consumeUserRateLimit).toHaveBeenCalledWith(
      "spara-gemini-nyckel",
      "anvandare-1",
      GEMINI_KEY_SAVE_LIMIT,
    );
    expect(mocks.validateGeminiApiKey).toHaveBeenCalled();
    expect(result.status).toBe("success");
  });

  it("frågar inte Google när spärren slagit till", async () => {
    mocks.consumeUserRateLimit.mockResolvedValue({
      status: "limited",
      retryInMinutes: 12,
    });

    const result = await saveGeminiKeyAction(idle, keyForm());

    expect(result).toEqual({
      status: "error",
      message:
        "Du har provat många nycklar den senaste timmen. Försök igen om 12 minuter.",
    });
    expect(mocks.validateGeminiApiKey).not.toHaveBeenCalled();
    expect(mocks.saveGeminiCredential).not.toHaveBeenCalled();
  });
});
