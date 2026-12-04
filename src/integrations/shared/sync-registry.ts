import "server-only";

import { syncCareergrainForProfile } from "@/integrations/careergrain/sync";
import { syncItjobbForProfile } from "@/integrations/itjobb/sync";
import { syncMunicipalitiesForProfile } from "@/integrations/kommun/sync";
import { syncPlatsbankenForProfile } from "@/integrations/platsbanken/sync";
import { syncTeamtailorForProfile } from "@/integrations/teamtailor/sync";
import { syncVakanserForProfile } from "@/integrations/vakanser/sync";
import type { JobSourceSlug } from "@/lib/job-sources";

type SyncFunction = (
  userId: string,
  profileId: string,
) => Promise<{ fetched: number; saved: number }>;

const syncers: Record<JobSourceSlug, SyncFunction> = {
  platsbanken: syncPlatsbankenForProfile,
  itjobb: syncItjobbForProfile,
  teamtailor: syncTeamtailorForProfile,
  kommun: syncMunicipalitiesForProfile,
  vakanser: syncVakanserForProfile,
  careergrain: syncCareergrainForProfile,
};

export function getSyncer(slug: string): SyncFunction | undefined {
  return syncers[slug as JobSourceSlug];
}
