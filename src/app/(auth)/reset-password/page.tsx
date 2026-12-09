import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { isEmailConfigured } from "@/lib/env";

export const metadata: Metadata = {
  title: "Nytt lösenord",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  if (!isEmailConfigured()) {
    notFound();
  }

  // Länkens token läses från adressen i klienten.
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}
