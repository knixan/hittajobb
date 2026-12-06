import { Suspense } from "react";
import type { Metadata } from "next";
import { SettingsIcon } from "lucide-react";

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
        aside={<SettingsIcon aria-hidden="true" className="size-8" />}
      />
      <div className="flex max-w-2xl flex-col gap-6">
        <Suspense
          fallback={
            <p className="text-sm text-muted-foreground">
              Laddar inställningar…
            </p>
          }
        >
          <GeminiSettings />
        </Suspense>
        <ChangePasswordForm />
        <AccountDataCard />
        <DeleteAccountForm />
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
