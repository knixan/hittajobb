import type { Metadata } from "next";

import { AuthForm } from "@/components/auth/auth-form";
import { isEmailConfigured } from "@/lib/env";

export const metadata: Metadata = {
  title: "Logga in",
  description:
    "Logga in på Jobbsamlaren för att se dina jobb, sökprofiler och ansökningar.",
  alternates: { canonical: "/sign-in" },
};

export default function SignInPage() {
  return <AuthForm mode="sign-in" canResetPassword={isEmailConfigured()} />;
}
