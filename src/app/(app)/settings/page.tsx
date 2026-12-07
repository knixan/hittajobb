import { Suspense } from "react";
import type { Metadata } from "next";

import { FormCardSkeleton } from "@/components/app/form-card-skeleton";
import { PageHeading } from "@/components/app/page-heading";
import { AccountDataCard } from "@/components/settings/account-data-card";
import { ChangePasswordForm } from "@/components/settings/change-password-form";
import { DeleteAccountForm } from "@/components/settings/delete-account-form";
import { GeminiKeyForm } from "@/components/settings/gemini-key-form";
import { getGeminiCredentialStatus } from "@/data/gemini-credentials";
import { requireCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Inställningar",
};

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        eyebrow="Konto"
        title="Inställningar"
        description="Hantera integrationer, lösenord och ditt konto."
        size="compact"
      />
      <div className="flex max-w-2xl flex-col gap-6">
        <Suspense
          fallback={
            <FormCardSkeleton label="Laddar Gemini-nyckeln…" fields={1} />
          }
        >
          <GeminiSettings />
        </Suspense>
        <ChangePasswordForm />
        <AccountDataCard />
        <section aria-labelledby="riskzon" className="mt-4 flex flex-col gap-3">
          <h2
            id="riskzon"
            className="text-sm font-semibold tracking-wide text-destructive uppercase"
          >
            Riskzon
          </h2>
          <DeleteAccountForm />
        </section>
      </div>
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
