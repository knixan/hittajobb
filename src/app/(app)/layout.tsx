import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";

import { AppNavigation } from "@/components/app/app-navigation";
import { SignOutButton } from "@/components/app/sign-out-button";
import { BrandLogo } from "@/components/app/brand-logo";
import { MobileMenu } from "@/components/app/mobile-menu";
import { ThemeToggle } from "@/components/app/theme-toggle";
import { SiteFooter } from "@/components/app/site-footer";
import { requireCurrentUser } from "@/lib/session";

// Inloggade sidor ska aldrig hamna i sökresultaten.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Suspense fallback={<AppShellFallback />}>
        <AuthenticatedApp>{children}</AuthenticatedApp>
      </Suspense>
      <SiteFooter />
    </>
  );
}

async function AuthenticatedApp({ children }: { children: React.ReactNode }) {
  const user = await requireCurrentUser();

  return (
    <div className="app-shell flex-1">
      <header className="app-header">
        <div className="app-header-inner">
          <Link
            href="/dashboard"
            aria-label="Jobbsamlaren – till jobböversikten"
          >
            <BrandLogo />
          </Link>
          <AppNavigation className="hidden lg:flex" isAdmin={user.isAdmin} />
          <div className="app-header-user">
            <ThemeToggle />
            <span className="app-user-avatar" title={user.name}>
              {user.name.slice(0, 2).toLocaleUpperCase("sv-SE")}
            </span>
            <div className="hidden lg:block">
              <SignOutButton />
            </div>
            <MobileMenu className="lg:hidden">
              <p className="text-sm text-muted-foreground">
                Inloggad som{" "}
                <span className="font-medium text-foreground">{user.name}</span>
              </p>
              <AppNavigation orientation="vertical" isAdmin={user.isAdmin} />
              <div className="border-t border-border pt-4">
                <SignOutButton />
              </div>
            </MobileMenu>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl px-5 py-9 sm:px-7 lg:px-10 lg:py-12">
        {children}
      </main>
    </div>
  );
}

function AppShellFallback() {
  return (
    <main className="flex flex-1 items-center justify-center">
      <p className="text-sm text-muted-foreground">Laddar din arbetsyta…</p>
    </main>
  );
}
