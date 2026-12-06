import { z } from "zod";

export const PAGE_SIZE = 50;
export const MAX_SHOWN = 1000;

const optionalText = z
  .string()
  .trim()
  .max(80)
  .optional()
  .catch(undefined)
  .transform((value) => value || undefined);

/**
 * Dashboardens filter från URL:en. Ogiltiga värden ignoreras i stället för att
 * ge ett fel, eftersom URL:en kan ha skrivits för hand.
 */
export const dashboardFiltersSchema = z.object({
  profile: optionalText,
  q: optionalText,
  location: optionalText,
  workplace: z.enum(["REMOTE", "HYBRID", "ONSITE"]).optional().catch(undefined),
  source: z
    .string()
    .regex(/^[a-z0-9-]{1,40}$/)
    .optional()
    .catch(undefined),
  sort: z.enum(["relevance", "date"]).catch("relevance"),
  status: z.string().max(20).optional().catch(undefined),
  /** Hur många jobb som visas. "Visa fler" ökar med PAGE_SIZE. */
  visa: z.coerce
    .number()
    .int()
    .min(PAGE_SIZE)
    .max(MAX_SHOWN)
    .catch(PAGE_SIZE)
    .transform((value) => Math.ceil(value / PAGE_SIZE) * PAGE_SIZE),
});

export type DashboardFilters = z.infer<typeof dashboardFiltersSchema>;

export function parseDashboardFilters(
  query: Record<string, string | string[] | undefined>,
): DashboardFilters {
  const first = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value[0] : value;
  return dashboardFiltersSchema.parse({
    profile: first(query.profile),
    q: first(query.q),
    location: first(query.location),
    workplace: first(query.workplace),
    source: first(query.source),
    sort: first(query.sort),
    status: first(query.status),
    visa: first(query.visa) ?? PAGE_SIZE,
  });
}

/** Länk till dashboarden med filtren; tomma värden och standardvärden utelämnas. */
export function dashboardHref(filters: Partial<DashboardFilters>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === "") continue;
    if (key === "sort" && value === "relevance") continue;
    if (key === "visa" && value === PAGE_SIZE) continue;
    params.set(key, String(value));
  }
  const search = params.toString();
  return search ? `/dashboard?${search}` : "/dashboard";
}
