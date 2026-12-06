import { getAccountExport } from "@/data/account-export";
import { getCurrentUserForMutation } from "@/lib/session";

/** Laddar ner användarens data som JSON (GDPR: tillgång och portabilitet). */
export async function GET() {
  const user = await getCurrentUserForMutation();

  if (!user) {
    return Response.json(
      { error: "Du måste vara inloggad." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const data = await getAccountExport(user.id);
    const date = data.exportedAt.slice(0, 10);

    return new Response(JSON.stringify(data, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="jobbsamlaren-data-${date}.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    console.error("Dataexporten misslyckades.");
    return Response.json(
      { error: "Dina data kunde inte hämtas. Försök igen." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
