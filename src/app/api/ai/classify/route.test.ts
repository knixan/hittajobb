import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  classify: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/session", () => ({
  getCurrentUserForMutation: mocks.getUser,
}));
vi.mock("@/services/ai/classify-job", () => ({
  AiRateLimitError: class extends Error {},
  JobMatchNotFoundError: class extends Error {},
  classifyJobForUser: mocks.classify,
}));

import { POST } from "@/app/api/ai/classify/route";
import { GeminiKeyMissingError } from "@/services/ai/gemini-errors";

const ID = "cjld2cjxh0000qzrmn831i7rn";

function request() {
  return new Request("http://localhost/api/ai/classify", {
    method: "POST",
    body: JSON.stringify({ jobId: ID, searchProfileId: ID }),
  });
}

function namedError(name: string, status?: number) {
  const error = new Error("{}") as Error & { status?: number };
  error.name = name;
  if (status !== undefined) error.status = status;
  return error;
}

describe("POST /api/ai/classify", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getUser.mockResolvedValue({ id: "user-1" });
  });

  it.each([
    [
      "saknad nyckel",
      new GeminiKeyMissingError(),
      409,
      "Lägg till en Gemini API-nyckel i Inställningar.",
    ],
    [
      "spärrad nyckel",
      namedError("ApiError", 403),
      409,
      "Gemini-nyckeln fungerar inte längre. Lägg in en ny i Inställningar.",
    ],
    [
      "Googles kvot slut",
      namedError("ApiError", 429),
      429,
      "Din Gemini-kvot är slut för stunden. Försök igen senare.",
    ],
    [
      "tidsgräns",
      namedError("AbortError"),
      504,
      "Gemini svarade inte inom två minuter. Försök igen om en stund.",
    ],
    [
      "504 DEADLINE_EXCEEDED från Google",
      namedError("ApiError", 504),
      504,
      "Gemini svarade inte inom två minuter. Försök igen om en stund.",
    ],
    [
      "okänt fel",
      new Error("intern detalj"),
      502,
      "Jobbet kunde inte klassificeras just nu.",
    ],
  ])("svarar rätt vid %s", async (_label, error, status, message) => {
    mocks.classify.mockRejectedValue(error);

    const response = await POST(request());

    expect(response.status).toBe(status);
    await expect(response.json()).resolves.toEqual({ error: message });
  });
});
