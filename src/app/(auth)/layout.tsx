import Link from "next/link";

import { BrandLogo } from "@/components/app/brand-logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-[radial-gradient(ellipse_at_70%_15%,#eadbff_0%,transparent_40%),radial-gradient(ellipse_at_10%_85%,#fff0e8_0%,transparent_42%),#faf8f7] px-6 py-12">
      <Link href="/" aria-label="Hittajobb – till startsidan">
        <BrandLogo />
      </Link>
      {children}
    </main>
  );
}
