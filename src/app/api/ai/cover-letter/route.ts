import { NextResponse } from "next/server";

import { getCurrentUserForMutation } from "@/lib/session";
import { generateCoverLetterRequestSchema } from "@/lib/validation/cover-letter";
import {
  AiRateLimitError,
  CoverLetterJobNotFoundError,
  CoverLetterProfileMissingError,
  generateCoverLetterForUser,
} from "@/services/ai/generate-cover-letter";
import {
  geminiErrorResponse,
  logGeminiError,
} from "@/services/ai/gemini-errors";

export async function POST(request: Request) {
  const user = await getCurrentUserForMutation();
  if (!user) {
    return NextResponse.json(
      { error: "Du måste vara inloggad." },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Ogiltig JSON." }, { status: 400 });
  }

  const parsed = generateCoverLetterRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Ogiltig begäran." }, { status: 400 });
  }

  try {
    const result = await generateCoverLetterForUser(
      user.id,
      parsed.data.jobId,
      parsed.data.searchProfileId,
    );
    return NextResponse.json({ result });
  } catch (error) {
    if (error instanceof AiRateLimitError) {
      return NextResponse.json({ error: error.message }, { status: 429 });
    }
    if (error instanceof CoverLetterJobNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof CoverLetterProfileMissingError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    logGeminiError("personligt brev", error);
    const geminiError = geminiErrorResponse(error);
    if (geminiError) {
      return NextResponse.json(
        { error: geminiError.message },
        { status: geminiError.status },
      );
    }

    return NextResponse.json(
      { error: "Personligt brev kunde inte genereras just nu." },
      { status: 502 },
    );
  }
}
