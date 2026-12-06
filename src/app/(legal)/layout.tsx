import { Suspense } from "react";
import Link from "next/link";

import { BrandLogo } from "@/components/app/brand-logo";
import { ThemeToggle } from "@/components/app/theme-toggle";
import {
  LandingHeaderLink,
  SignedOutHeaderLink,
} from "@/components/landing/landing-auth-links";

export default function LegalLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="landing-surface flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Link href="/" aria-label="Jobbsamlaren – till startsidan">
          <BrandLogo />
        </Link>
        {/* Samma som startsidan: Logga in/Registrera, eller Till mina jobb. */}
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Suspense fallback={<SignedOutHeaderLink />}>
            <LandingHeaderLink />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pb-16 pt-2 sm:px-8">
        {children}
      </main>
    </div>
  );
}
