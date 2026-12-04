import type { Metadata } from "next";

import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Skapa konto",
};

export default function SignUpPage() {
  return <AuthForm mode="sign-up" />;
}
