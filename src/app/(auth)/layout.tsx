import Link from "next/link";

import { BrandLogo } from "@/components/app/brand-logo";
import { ThemeToggle } from "@/components/app/theme-toggle";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="landing-surface flex flex-1 flex-col items-center justify-center gap-8 px-6 py-12">
      <div className="flex items-center gap-4">
        <Link href="/" aria-label="Jobbsamlaren – till startsidan">
          <BrandLogo />
        </Link>
        <ThemeToggle />
      </div>
      {children}
    </main>
  );
}
