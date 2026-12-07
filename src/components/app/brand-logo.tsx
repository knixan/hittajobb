import Image from "next/image";

import { cn } from "@/lib/utils";

export function BrandLogo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <Image
        src="/image/jobbsamlaren-logga.webp"
        alt=""
        width={174}
        height={176}
        className="h-9 w-auto shrink-0 sm:h-11"
        loading="eager"
      />
      <span className="font-heading text-sm font-bold tracking-tight text-foreground sm:text-lg">
        Jobbsamlaren
      </span>
    </span>
  );
}
