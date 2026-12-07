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

  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json(
      { error: "Ogiltig autentisering." },
      { status: 401 },
    );
  }

  return NextResponse.json(await syncDueProfiles());
}
