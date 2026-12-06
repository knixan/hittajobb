/** Hur länge ett AI-anrop får ta innan appen ger upp. */
export const GEMINI_TIMEOUT_MS = 120_000;

/** Hur länge kontrollen av en ny nyckel får ta. */
export const GEMINI_KEY_CHECK_TIMEOUT_MS = 15_000;

/** Användaren har ingen sparad Gemini-nyckel. */
export class GeminiKeyMissingError extends Error {
  constructor() {
    super("Användaren saknar en Gemini API-nyckel.");
    this.name = "GeminiKeyMissingError";
  }
}

export type GeminiErrorResponse = { status: number; message: string };

/**
 * Översätter ett fel från Gemini-anropet till status och ett svenskt
 * meddelande. Returnerar null för okända fel, så att anroparen visar sitt
 * eget allmänna fel. Googles egen feltext skickas aldrig vidare.
 */
export function geminiErrorResponse(
  error: unknown,
): GeminiErrorResponse | null {
  if (error instanceof GeminiKeyMissingError) {
    return {
      status: 409,
      message: "Lägg till en Gemini API-nyckel i Inställningar.",
    };
  }

  if (!(error instanceof Error)) return null;

  const status = apiErrorStatus(error);

  // httpOptions.timeout i @google/genai skickas även till Google som
  // servergräns. Oftast svarar Google då 504 DEADLINE_EXCEEDED; annars
  // avbryter klienten själv med en AbortSignal.
  if (
    error.name === "AbortError" ||
    error.name === "TimeoutError" ||
    status === 504 ||
    status === 408
  ) {
    return {
      status: 504,
      message: "Gemini svarade inte inom två minuter. Försök igen om en stund.",
    };
  }

  if (status === null) return null;

  if (status === 401 || status === 403 || isInvalidKey(status, error)) {
    return {
      status: 409,
      message:
        "Gemini-nyckeln fungerar inte längre. Lägg in en ny i Inställningar.",
    };
  }

  if (status === 429) {
    return {
      status: 429,
      message: "Din Gemini-kvot är slut för stunden. Försök igen senare.",
    };
  }

  if (status === 503) {
    return {
      status: 503,
      message: "Gemini är överbelastat just nu. Försök igen om en stund.",
    };
  }

  if (status === 500) {
    return {
      status: 502,
      message: "Gemini hade ett tillfälligt fel. Försök igen om en stund.",
    };
  }

  return null;
}

/** Hur länge appen väntar innan den försöker igen efter ett tillfälligt fel. */
export const GEMINI_RETRY_DELAY_MS = 2_000;

/** Googles svar när modellen är överbelastad (503) eller har ett internt fel (500). */
const RETRYABLE_STATUSES = new Set([500, 503]);

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

/**
 * Kör ett Gemini-anrop och försöker en gång till efter en kort paus om Google
 * svarar 503 eller 500. Andra fel, även timeout och slut på kvot, kastas
 * direkt: ett nytt försök hjälper inte där och skulle bara förlänga väntan.
 */
export async function withGeminiRetry<T>(
  call: () => Promise<T>,
  wait: (ms: number) => Promise<void> = sleep,
): Promise<T> {
  try {
    return await call();
  } catch (error) {
    const status = error instanceof Error ? apiErrorStatus(error) : null;
    if (status === null || !RETRYABLE_STATUSES.has(status)) throw error;
    await wait(GEMINI_RETRY_DELAY_MS);
    return call();
  }
}

/**
 * Skriver ett AI-fel till serverloggen: funktion, feltyp och HTTP-status.
 * Felmeddelandet loggas aldrig, eftersom det kan innehålla delar av AI-svaret
 * (text från CV eller personligt brev).
 */
export function logGeminiError(feature: string, error: unknown) {
  const name = error instanceof Error ? error.name : typeof error;
  const status = error instanceof Error ? apiErrorStatus(error) : null;
  console.error(
    `AI (${feature}) misslyckades: ${name}${status === null ? "" : ` ${status}`}.`,
  );
}

/** HTTP-status från SDK:ns ApiError, som har name "ApiError" och status. */
function apiErrorStatus(error: Error) {
  if (error.name !== "ApiError") return null;
  const status = (error as Error & { status?: unknown }).status;
  return typeof status === "number" ? status : null;
}

/** Google svarar 400 med API_KEY_INVALID när nyckeln är ogiltig eller borttagen. */
function isInvalidKey(status: number, error: Error) {
  return (
    status === 400 &&
    /API_KEY_INVALID|API key not valid|API key expired/i.test(error.message)
  );
}
