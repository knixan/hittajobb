"use server";

import "server-only";

import { requireCurrentUserForMutation } from "@/lib/session";
import {
  ALLOWED_CV_TYPES,
  MAX_CV_SIZE_BYTES,
  type CvProfileSuggestion,
} from "@/lib/validation/cv";
import { analyzeCvForUser } from "@/services/ai/analyze-cv";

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
    return {
      status: "error",
      message: "Ladda upp en CV-fil.",
      suggestions: [],
    };
  }

  if (
    !ALLOWED_CV_TYPES.includes(file.type as (typeof ALLOWED_CV_TYPES)[number])
  ) {
    return {
      status: "error",
      message: "Filtypen stöds inte. Ladda upp PDF eller TXT.",
      suggestions: [],
    };
  }

  if (file.size > MAX_CV_SIZE_BYTES) {
    return {
      status: "error",
      message: "Filen är för stor. Max 5 MB.",
      suggestions: [],
    };
  }

  const user = await requireCurrentUserForMutation();

  let text: string;
  if (file.type === "text/plain") {
    text = await file.text();
  } else {
    // For PDF, extract text from the binary content
    text = await extractTextFromPdf(file);
  }

  if (text.trim().length < 50) {
    return {
      status: "error",
      message:
        "Kunde inte extrahera tillräckligt med text. Prova en annan fil.",
      suggestions: [],
    };
  }

  try {
    const result = await analyzeCvForUser(user.id, text);
    return {
      status: "success",
      message: `${result.profiles.length} profilförslag baserade på ditt CV.`,
      suggestions: result.profiles,
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes("Gemini API-nyckel")) {
      return {
        status: "error",
        message:
          "Lägg till en giltig Gemini API-nyckel under Inställningar först.",
        suggestions: [],
      };
    }
    return {
      status: "error",
      message: "CV-analysen misslyckades. Försök igen.",
      suggestions: [],
    };
  }
}

async function extractTextFromPdf(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  // Simple PDF text extraction: find text between BT/ET operators
  // and decode basic text strings. For production, use a proper PDF library.
  const raw = new TextDecoder("latin1").decode(bytes);
  const textParts: string[] = [];

  // Extract text from PDF stream objects
  const streamPattern = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let streamMatch;
  while ((streamMatch = streamPattern.exec(raw)) !== null) {
    const content = streamMatch[1] ?? "";
    // Find text show operators: Tj and TJ
    const tjPattern = /\(([^)]*)\)\s*Tj/g;
    let tjMatch;
    while ((tjMatch = tjPattern.exec(content)) !== null) {
      if (tjMatch[1]) textParts.push(tjMatch[1]);
    }
  }

  // Also try to extract plain text strings from the PDF
  const textPattern = /\(([^()]{2,})\)/g;
  let textMatch;
  while ((textMatch = textPattern.exec(raw)) !== null) {
    const candidate = textMatch[1] ?? "";
    // Filter to strings that look like text (mostly printable chars)
    if (/^[\x20-\x7E\xC0-\xFF]{5,}/.test(candidate)) {
      textParts.push(candidate);
    }
  }

  return [...new Set(textParts)].join(" ").replace(/\s+/g, " ").trim();
}
