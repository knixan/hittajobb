import { Skeleton } from "@/components/ui/skeleton";

/** Platshållare för de egna länkarna medan de hämtas. */
export function JobSiteListSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Laddar länkar…</span>
      <div aria-hidden="true" className="flex flex-col gap-3">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-5 w-1/2" />
      </div>
    </div>
  );
}
