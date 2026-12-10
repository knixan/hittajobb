import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { VerifyEmailOutcome } from "@/components/auth/verify-email-result";
import { isEmailConfigured } from "@/lib/env";

export const metadata: Metadata = {
  title: "Bekräfta e-post",
  robots: { index: false, follow: false },
};

// Verifieringslänken leder hit, med ?error= om den gått ut eller är ogiltig.
export default function VerifyEmailPage({
  searchParams,
}: PageProps<"/verify-email">) {
  if (!isEmailConfigured()) {
    notFound();
  }

  // Adressen läses inom Suspense, annars kan sidan inte förrenderas.
  return (
    <Suspense fallback={null}>
      <VerifyEmailOutcome searchParams={searchParams} />
    </Suspense>
  );
}
