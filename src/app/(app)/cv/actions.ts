"use server";

import "server-only";

import { extractText, getDocumentProxy } from "unpdf";

import { getCurrentUserForMutation } from "@/lib/session";
import {
  ALLOWED_CV_TYPES,
  CV_TOO_LARGE_MESSAGE,
  hasValidCvSignature,
  MAX_CV_SIZE_BYTES,
  type AllowedCvType,
  type CvProfileSuggestion,
} from "@/lib/validation/cv";
import { AiRateLimitError, analyzeCvForUser } from "@/services/ai/analyze-cv";
import {
  geminiErrorResponse,
  logGeminiError,
} from "@/services/ai/gemini-errors";

export type CvAnalysisState = {
  status: "idle" | "success" | "error";
  message: string;
  suggestions: CvProfileSuggestion[];
};

export async function analyzeCvAction(
  _previousState: CvAnalysisState,
  formData: FormData,
): Promise<CvAnalysisState> {
  const file = formData.get("cv");
  if (!(file instanceof File) || file.size === 0) {
    return errorState("Ladda upp en CV-fil.");
  }

  if (
    !ALLOWED_CV_TYPES.includes(file.type as (typeof ALLOWED_CV_TYPES)[number])
  ) {
    return errorState("Filtypen stöds inte. Ladda upp PDF eller TXT.");
  }

  if (file.size > MAX_CV_SIZE_BYTES) {
    return errorState(CV_TOO_LARGE_MESSAGE);
  }

  // Undantag från ordningen i AGENTS.md: inloggningen kontrolleras före
  // inläsningen av filen, eftersom det är den dyra delen. Annars kan den som
  // inte är inloggad få servern att läsa in stora PDF:er om och om igen.
  const user = await getCurrentUserForMutation();
  if (!user) {
    return errorState("Du måste vara inloggad för att analysera ett CV.");
  }

  const type = file.type as AllowedCvType;
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!hasValidCvSignature(bytes, type)) {
    return errorState("Filens innehåll stämmer inte med den angivna filtypen.");
  }

  let text = "";
  try {
    text =
      type === "text/plain"
        ? new TextDecoder("utf-8", { fatal: true }).decode(bytes)
        : await extractTextFromPdf(bytes);
  } catch {
    return errorState(
      "Kunde inte läsa filen. Kontrollera att den inte är skadad eller lösenordsskyddad.",
    );
  }

  if (text.trim().length < 50) {
    return errorState(
      "Kunde inte extrahera tillräckligt med text. Prova en annan fil.",
    );
  }

  try {
    const result = await analyzeCvForUser(user.id, text);
    return {
      status: "success",
      message: `${result.profiles.length} profilförslag baserade på ditt CV.`,
      suggestions: result.profiles,
    };
  } catch (error) {
    if (error instanceof AiRateLimitError) {
      return errorState(error.message);
    }
    logGeminiError("CV-analys", error);
    const geminiError = geminiErrorResponse(error);
    if (geminiError) {
      return errorState(geminiError.message);
    }
    return errorState("CV-analysen misslyckades. Försök igen.");
  }
}

async function extractTextFromPdf(bytes: Uint8Array): Promise<string> {
  const pdf = await getDocumentProxy(bytes);
  const { text } = await extractText(pdf, { mergePages: true });
  return text.replace(/\s+/g, " ").trim();
}

function errorState(message: string): CvAnalysisState {
  return { status: "error", message, suggestions: [] };
}
