import Link from "next/link";

import { STATUS_TABS, type StatusTab } from "@/lib/job-status";
import { cn } from "@/lib/utils";

type StatusTabsProps = {
  active: StatusTab;
  counts: Record<StatusTab, number>;
  /** Flikens länk, med övriga filter kvar. */
  hrefFor: (tab: StatusTab) => string;
};

export function StatusTabs({ active, counts, hrefFor }: StatusTabsProps) {
  return (
    <nav
      aria-label="Status"
      className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-border/70"
    >
      {STATUS_TABS.map((tab) => (
        <Link
          key={tab.value}
          href={hrefFor(tab.value)}
          aria-current={tab.value === active ? "page" : undefined}
          className={cn(
            "-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground",
            tab.value === active
              ? "border-primary text-foreground"
              : "border-transparent",
          )}
        >
          {tab.label}
          <span
            className={cn(
              "rounded-full px-1.5 text-xs tabular-nums",
              tab.value === active
                ? "bg-primary text-primary-foreground"
                : "bg-muted",
            )}
          >
            {counts[tab.value]}
          </span>
        </Link>
      ))}
    </nav>
  );
}
