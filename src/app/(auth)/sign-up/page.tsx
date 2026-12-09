import type { Metadata } from "next";

import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Skapa konto",
  description:
    "Skapa ett gratis konto på Jobbsamlaren och samla relevanta jobb från Platsbanken, ITjobb.se, företag och kommuner på ett ställe.",
  alternates: { canonical: "/sign-up" },
};

export default function SignUpPage() {
  return <AuthForm mode="sign-up" />;
}
