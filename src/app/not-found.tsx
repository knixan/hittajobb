import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-sm font-semibold text-brand-purple">404</p>
      <h1 className="font-heading text-3xl font-bold tracking-tight">
        Sidan finns inte
      </h1>
      <p className="max-w-md text-muted-foreground">
        Länken kan vara fel, eller så har sidan tagits bort.
      </p>
      <Link href="/dashboard" className={buttonVariants()}>
        Till dina jobb
      </Link>
    </div>
  );
}
