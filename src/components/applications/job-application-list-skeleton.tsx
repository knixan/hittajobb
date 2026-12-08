import { Skeleton } from "@/components/ui/skeleton";

/** Platshållare för ansökningarna medan de hämtas. */
export function JobApplicationListSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Laddar sökta jobb…</span>
      <div aria-hidden="true" className="flex flex-col gap-3">
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex flex-col gap-2 rounded-xl border p-4">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-4 w-1/4" />
          </div>
        ))}
      </div>
    </div>
  );
}
