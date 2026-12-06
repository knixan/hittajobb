import { afterEach, describe, expect, it, vi } from "vitest";

import {
  GEMINI_RETRY_DELAY_MS,
  geminiErrorResponse,
  GeminiKeyMissingError,
  logGeminiError,
  withGeminiRetry,
} from "@/services/ai/gemini-errors";

/** Samma form som ApiError i @google/genai: name, status och JSON-meddelande. */
function apiError(status: number, message = "{}") {
  const error = new Error(message) as Error & { status: number };
  error.name = "ApiError";
  error.status = status;
  return error;
}

function abortError(name: "AbortError" | "TimeoutError") {
  const error = new Error("This operation was aborted");
  error.name = name;
  return error;
}

describe("geminiErrorResponse", () => {
  it("ber om en nyckel när användaren saknar en", () => {
    expect(geminiErrorResponse(new GeminiKeyMissingError())).toEqual({
      status: 409,
      message: "Lägg till en Gemini API-nyckel i Inställningar.",
    });
  });

  it.each([401, 403])("säger att nyckeln är spärrad vid %i", (status) => {
    expect(geminiErrorResponse(apiError(status))).toEqual({
      status: 409,
      message:
        "Gemini-nyckeln fungerar inte längre. Lägg in en ny i Inställningar.",
    });
  });

  it("känner igen en ogiltig nyckel i ett 400-svar", () => {
    const error = apiError(
      400,
      '{"error":{"code":400,"message":"API key not valid. Please pass a valid API key.","status":"INVALID_ARGUMENT","details":[{"reason":"API_KEY_INVALID"}]}}',
    );
    expect(geminiErrorResponse(error)?.status).toBe(409);
  });

  it("räknar inte varje 400-svar som en ogiltig nyckel", () => {
    expect(
      geminiErrorResponse(apiError(400, '{"error":{"message":"Bad JSON"}}')),
    ).toBeNull();
  });

  it("säger att Googles kvot är slut vid 429", () => {
    expect(geminiErrorResponse(apiError(429))).toEqual({
      status: 429,
      message: "Din Gemini-kvot är slut för stunden. Försök igen senare.",
    });
  });

  it.each(["AbortError", "TimeoutError"] as const)(
    "säger att Gemini inte svarade vid %s",
    (name) => {
      expect(geminiErrorResponse(abortError(name))).toEqual({
        status: 504,
        message:
          "Gemini svarade inte inom två minuter. Försök igen om en stund.",
      });
    },
  );

  // Sett i appen 2026-12-06: SDK:n skickar tidsgränsen till Google, som svarar
  // 504 DEADLINE_EXCEEDED innan klienten själv hinner avbryta.
  it.each([504, 408])(
    "säger att Gemini inte svarade när Google svarar %i",
    (status) => {
      const error = apiError(
        status,
        '{"error":{"code":504,"message":"Deadline expired before operation could complete.","status":"DEADLINE_EXCEEDED"}}',
      );
      expect(geminiErrorResponse(error)).toEqual({
        status: 504,
        message:
          "Gemini svarade inte inom två minuter. Försök igen om en stund.",
      });
    },
  );

  it("lämnar okända fel åt anroparen", () => {
    expect(geminiErrorResponse(apiError(502))).toBeNull();
    expect(geminiErrorResponse(new Error("Något annat"))).toBeNull();
    expect(geminiErrorResponse("inte ett fel")).toBeNull();
  });

  it("skickar aldrig vidare Googles feltext", () => {
    const response = geminiErrorResponse(
      apiError(403, '{"error":{"message":"hemlig detalj från Google"}}'),
    );
    expect(response?.message).not.toContain("hemlig");
  });
});

// Sett i appen 2026-12-06: Google svarade 503 UNAVAILABLE "This model is
// currently experiencing high demand" och användaren fick bara ett allmänt fel.
describe("geminiErrorResponse vid tillfälliga fel hos Google", () => {
  it("säger att Gemini är överbelastat vid 503", () => {
    const error = apiError(
      503,
      '{"error":{"code":503,"message":"This model is currently experiencing high demand.","status":"UNAVAILABLE"}}',
    );
    expect(geminiErrorResponse(error)).toEqual({
      status: 503,
      message: "Gemini är överbelastat just nu. Försök igen om en stund.",
    });
  });

  it("säger att Gemini hade ett tillfälligt fel vid 500", () => {
    expect(geminiErrorResponse(apiError(500))).toEqual({
      status: 502,
      message: "Gemini hade ett tillfälligt fel. Försök igen om en stund.",
    });
  });
});

describe("withGeminiRetry", () => {
  it("returnerar svaret direkt när första försöket lyckas", async () => {
    const call = vi.fn().mockResolvedValue("svar");
    const wait = vi.fn().mockResolvedValue(undefined);

    await expect(withGeminiRetry(call, wait)).resolves.toBe("svar");
    expect(call).toHaveBeenCalledTimes(1);
    expect(wait).not.toHaveBeenCalled();
  });

  it.each([503, 500])(
    "försöker en gång till efter en paus vid %i",
    async (status) => {
      const call = vi
        .fn()
        .mockRejectedValueOnce(apiError(status))
        .mockResolvedValueOnce("svar");
      const wait = vi.fn().mockResolvedValue(undefined);

      await expect(withGeminiRetry(call, wait)).resolves.toBe("svar");
      expect(call).toHaveBeenCalledTimes(2);
      expect(wait).toHaveBeenCalledWith(GEMINI_RETRY_DELAY_MS);
      expect(GEMINI_RETRY_DELAY_MS).toBe(2_000);
    },
  );

  it("ger upp efter två försök och kastar det sista felet", async () => {
    const second = apiError(503, "andra");
    const call = vi
      .fn()
      .mockRejectedValueOnce(apiError(503, "första"))
      .mockRejectedValueOnce(second);
    const wait = vi.fn().mockResolvedValue(undefined);

    await expect(withGeminiRetry(call, wait)).rejects.toBe(second);
    expect(call).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["kvoten är slut (429)", apiError(429)],
    ["ett 400-fel", apiError(400)],
    ["Google svarar 504", apiError(504)],
    ["timeout i klienten", abortError("TimeoutError")],
    ["ett vanligt fel", new Error("Något annat")],
  ])("försöker inte igen när %s", async (_label, error) => {
    const call = vi.fn().mockRejectedValue(error);
    const wait = vi.fn().mockResolvedValue(undefined);

    await expect(withGeminiRetry(call, wait)).rejects.toBe(error);
    expect(call).toHaveBeenCalledTimes(1);
    expect(wait).not.toHaveBeenCalled();
  });
});

describe("logGeminiError", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loggar funktion, feltyp och status", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    logGeminiError("personligt brev", apiError(503));

    expect(log).toHaveBeenCalledWith(
      "AI (personligt brev) misslyckades: ApiError 503.",
    );
  });

  it("loggar aldrig felmeddelandet, som kan innehålla text från CV:t", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    logGeminiError(
      "CV-analys",
      new SyntaxError('"Anna Andersson, 19850101-1234" is not valid JSON'),
    );

    expect(log).toHaveBeenCalledWith(
      "AI (CV-analys) misslyckades: SyntaxError.",
    );
    expect(log.mock.calls.flat().join(" ")).not.toContain("Anna");
  });
});
