import { describe, expect, it } from "vitest";

import {
  geminiErrorResponse,
  GeminiKeyMissingError,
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
    expect(geminiErrorResponse(apiError(500))).toBeNull();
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
