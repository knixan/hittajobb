import { Suspense } from "react";
import Link from "next/link";
import { CircleHelpIcon, HeartIcon, InfoIcon } from "lucide-react";

import { BrandLogo } from "@/components/app/brand-logo";
import { MobileMenu } from "@/components/app/mobile-menu";
import { ThemeToggle } from "@/components/app/theme-toggle";
import {
  LandingHeaderLink,
  SignedOutHeaderLink,
} from "@/components/landing/landing-auth-links";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Länkar till sektioner på startsidan, i samma ordning som på sidan. */
const sectionLinks = [
  { href: "/#sa-funkar-det", label: "Så funkar det", icon: InfoIcon },
  { href: "/#vanliga-fragor", label: "Vanliga frågor", icon: CircleHelpIcon },
  { href: "/#donera", label: "Stöd oss", icon: HeartIcon },
] as const;

/** Sidhuvudet på startsidan, inloggning, registrering och de juridiska sidorna. */
export function PublicHeader() {
  return (
    <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-5 py-5 sm:px-8">
      <Link href="/" aria-label="Jobbsamlaren – till startsidan">
        <BrandLogo />
      </Link>

      <div className="flex items-center gap-2">
        <SectionLinks className="hidden lg:flex" />
        <ThemeToggle />
        {/* Sessionen läses vid förfrågan; det statiska skalet visar utloggat läge. */}
        <div className="hidden lg:block">
          <AccountLinks />
        </div>
        <MobileMenu className="lg:hidden">
          <SectionLinks className="flex flex-col items-stretch" />
          {/* Kontoknapparna delar på hela bredden i menyn. */}
          <div className="flex border-t border-border pt-4 [&_a]:flex-1 [&_nav]:w-full">
            <AccountLinks />
          </div>
        </MobileMenu>
      </div>
    </header>
  );
}

function SectionLinks({ className }: { className?: string }) {
  return (
    <nav aria-label="Om Jobbsamlaren" className={cn("gap-1", className)}>
      {sectionLinks.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn(buttonVariants({ variant: "ghost" }), "justify-start")}
        >
          <Icon aria-hidden="true" className="text-brand-purple" />
          {label}
        </Link>
      ))}
    </nav>
  );
}

function AccountLinks() {
  return (
    <Suspense fallback={<SignedOutHeaderLink />}>
      <LandingHeaderLink />
    </Suspense>
  );
}
