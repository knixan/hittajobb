import type { Metadata } from "next";

import { AuthForm } from "@/components/auth/auth-form";
import { isEmailConfigured } from "@/lib/env";

export const metadata: Metadata = {
  title: "Logga in",
};

export default function SignInPage() {
  return <AuthForm mode="sign-in" canResetPassword={isEmailConfigured()} />;
}
