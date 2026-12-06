import type { Metadata } from "next";

import { Terms } from "@/components/legal/terms";

export const metadata: Metadata = {
  title: "Villkor",
};

export default function TermsPage() {
  return <Terms />;
}
