import { createHash, timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import { syncDueProfiles } from "@/integrations/shared/sync-due-profiles";
import { getCronSecret } from "@/lib/env";

/** Vercels gräns för funktionen, i sekunder. */
export const maxDuration = 300;

export async function GET(request: Request) {
  const cronSecret = getCronSecret();
  if (!cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET är inte konfigurerad." },
      { status: 500 },
    );
  }

  const authHeader = request.headers.get("authorization") ?? "";
  if (!safeEqual(authHeader, `Bearer ${cronSecret}`)) {
    return NextResponse.json(
      { error: "Ogiltig autentisering." },
      { status: 401 },
    );
  }

  return NextResponse.json(await syncDueProfiles());
}

/**
 * Jämför i konstant tid, så att svarstiden inte avslöjar hur stor del av
 * hemligheten som stämde. Hashningen ger lika långa buffertar, vilket
 * timingSafeEqual kräver, utan att längden läcker.
 */
function safeEqual(actual: string, expected: string) {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(actual), digest(expected));
}
