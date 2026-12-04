import { SearchIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export function BrandLogo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 whitespace-nowrap",
        className,
      )}
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-brand-purple text-white">
        <SearchIcon aria-hidden="true" className="size-[17px] stroke-[2]" />
      </span>
      <span className="font-sans text-lg leading-none font-semibold tracking-tight">
        <span className="text-brand-navy">hitta</span>
        <span className="text-brand-purple">jobb</span>
        <span className="text-brand-navy">.</span>
      </span>
    </span>
  );
}
