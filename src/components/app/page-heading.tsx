import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function PageHeading({
  eyebrow,
  title,
  description,
  aside,
  size = "default",
}: {
  eyebrow: string;
  title: string;
  description: string;
  aside?: ReactNode;
  /** compact: lägre rubrik för formulär-, redigerings- och inställningssidor. */
  size?: "default" | "compact";
}) {
  return (
    <div
      className={cn(
        "page-heading",
        size === "compact" && "page-heading-compact",
      )}
    >
      <div className="relative z-10 flex flex-col gap-2">
        <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p>
        <h1 className="page-heading-title">{title}</h1>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
          {description}
        </p>
      </div>
      {aside ? <div className="page-heading-aside">{aside}</div> : null}
    </div>
  );
}
