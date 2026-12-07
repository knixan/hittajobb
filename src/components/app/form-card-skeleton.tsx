import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

type FormCardSkeletonProps = {
  /** Texten för skärmläsare, till exempel "Laddar sökprofilen…". */
  label: string;
  /** Antal fält i formuläret. */
  fields?: number;
  /** Visa rubrik och beskrivning överst i kortet. */
  withHeader?: boolean;
};

/** Platshållare för ett formulär i ett kort medan datan hämtas. */
export function FormCardSkeleton({
  label,
  fields = 3,
  withHeader = true,
}: FormCardSkeletonProps) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <Card aria-hidden="true">
        {withHeader ? (
          <CardHeader className="gap-2">
            <Skeleton className="size-5 rounded-md" />
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-full max-w-md" />
          </CardHeader>
        ) : null}
        <CardContent className="flex flex-col gap-6">
          {Array.from({ length: fields }, (_, index) => (
            <div key={index} className="flex flex-col gap-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
          ))}
          <Skeleton className="h-9 w-24 rounded-lg" />
        </CardContent>
      </Card>
    </div>
  );
}
