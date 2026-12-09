import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { isEmailConfigured } from "@/lib/env";

export const metadata: Metadata = {
  title: "Glömt lösenord",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  // Utan Resend går det inte att skicka länken.
  if (!isEmailConfigured()) {
    notFound();
  }

  return <ForgotPasswordForm />;
}
