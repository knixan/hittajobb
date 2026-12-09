import type { Metadata } from "next";

import { PrivacyPolicy } from "@/components/legal/privacy-policy";

export const metadata: Metadata = {
  title: "Integritetspolicy",
  description:
    "Så hanterar Jobbsamlaren dina personuppgifter, din Gemini-nyckel och ditt CV.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return <PrivacyPolicy />;
}
