import type { Metadata } from "next";

import { Terms } from "@/components/legal/terms";

export const metadata: Metadata = {
  title: "Villkor",
  description: "Villkoren för att använda Jobbsamlaren.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return <Terms />;
}
