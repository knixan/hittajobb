import Image from "next/image";

import { cn } from "@/lib/utils";

export function BrandLogo({ className }: { className?: string }) {
  return (
    <Image
      src="/image/jobbsamlaren-symbol.svg"
      alt="Jobbsamlaren"
      width={512}
      height={512}
      className={cn("size-10 sm:size-11", className)}
      loading="eager"
      unoptimized
    />
  );
}
