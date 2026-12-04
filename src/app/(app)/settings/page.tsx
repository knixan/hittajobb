import { Suspense } from "react";
import type { Metadata } from "next";

import { GeminiKeyForm } from "@/components/settings/gemini-key-form";
import { getGeminiCredentialStatus } from "@/data/gemini-credentials";
import { requireCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Inställningar",
};

export default function SettingsPage() {
  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-muted-foreground">Konto</p>
        <h1 className="text-3xl font-semibold tracking-tight">Inställningar</h1>
        <p className="text-muted-foreground">
          Hantera integrationer och hemligheter för ditt konto.
        </p>
      </div>
      <Suspense
        fallback={
          <p className="text-sm text-muted-foreground">Laddar inställningar…</p>
        }
      >
        <GeminiSettings />
      </Suspense>
    </div>
  );
}

async function GeminiSettings() {
  const user = await requireCurrentUser();
  const status = await getGeminiCredentialStatus(user.id);

  return (
    <GeminiKeyForm
      configured={status.configured}
      lastFour={status.lastFour}
      validatedAt={
        status.validatedAt
          ? new Intl.DateTimeFormat("sv-SE", {
              dateStyle: "medium",
              timeStyle: "short",
            }).format(status.validatedAt)
          : null
      }
    />
  );
}
