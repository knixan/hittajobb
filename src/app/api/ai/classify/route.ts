import { NextResponse } from "next/server";

import { getCurrentUserForMutation } from "@/lib/session";
import { classifyJobRequestSchema } from "@/lib/validation/ai";
import {
  AiRateLimitError,
  classifyJobForUser,
  JobMatchNotFoundError,
} from "@/services/ai/classify-job";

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

  const parsed = classifyJobRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Ogiltig begäran." }, { status: 400 });
  }

  try {
    const result = await classifyJobForUser(
      user.id,
      parsed.data.jobId,
      parsed.data.searchProfileId,
    );
    return NextResponse.json({ result });
  } catch (error) {
    if (error instanceof AiRateLimitError) {
      return NextResponse.json({ error: error.message }, { status: 429 });
    }
    if (error instanceof JobMatchNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof Error && error.message.includes("Gemini API-nyckel")) {
      return NextResponse.json(
        { error: "Lägg till en giltig Gemini API-nyckel i Inställningar." },
        { status: 409 },
      );
    }

    return NextResponse.json(
      { error: "Jobbet kunde inte klassificeras just nu." },
      { status: 502 },
    );
  }
}
