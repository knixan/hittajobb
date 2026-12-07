import type { DueProfilesSyncSummary } from "@/integrations/shared/sync-due-profiles";
import type { ProfileSyncResult } from "@/integrations/shared/sync-registry";
import { getJobSource, type JobSourceSlug } from "@/lib/job-sources";

export type SyncMessage = {
  status: "success" | "warning" | "error";
  message: string;
};

/**
 * Användarvänt meddelande efter "Hämta nya jobb". Säger hur många jobb som är
 * nya, och varför resten inte syns under Nya. Källornas interna fel visas
 * aldrig.
 */
export function syncMessage({ sources }: ProfileSyncResult): SyncMessage {
  if (sources.length === 0) {
    return {
      status: "error",
      message: "Sökprofilen har inga tillgängliga jobbkällor.",
    };
  }

  const failedLabels = sources
    .filter((source) => !source.ok)
    .map((source) => getJobSource(source.slug as JobSourceSlug).label);
  const succeeded = sources.filter((source) => source.ok);

  if (succeeded.length === 0) {
    return {
      status: "error",
      message: `Inga jobb kunde hämtas. Kunde inte nå: ${failedLabels.join(", ")}. Försök igen senare.`,
    };
  }

  const sum = (key: "saved" | "new" | "hidden" | "excluded") =>
    succeeded.reduce((total, source) => total + source[key], 0);
  const saved = sum("saved");
  const newCount = sum("new");
  const hidden = sum("hidden");
  const excluded = sum("excluded");

  const headline =
    newCount === 0
      ? "Inga nya jobb."
      : `${newCount} ${newCount === 1 ? "nytt jobb" : "nya jobb"}.`;
  const sourceCount =
    failedLabels.length > 0
      ? `${succeeded.length} av ${sources.length} källor`
      : `${succeeded.length} ${succeeded.length === 1 ? "källa" : "källor"}`;
  const notShown = [
    excluded > 0 ? `${excluded} utesluts av profilens filter` : null,
    hidden > 0 ? `${hidden} har du tagit bort tidigare` : null,
  ].filter((part) => part !== null);

  const found = `${saved} hittades från ${sourceCount}`;
  const details =
    notShown.length > 0 ? `${found}; ${notShown.join(" och ")}.` : `${found}.`;
  const message = `${headline} ${details}`;

  if (failedLabels.length > 0) {
    return {
      status: "warning",
      message: `${message} Kunde inte nå: ${failedLabels.join(", ")}.`,
    };
  }
  return { status: "success", message };
}

/**
 * Sammanfattning efter "Starta synk nu" på /admin. Bara antal: profilnamn och
 * källornas interna fel visas aldrig.
 */
export function dueProfilesSyncMessage({
  synced,
  skipped,
  results,
}: DueProfilesSyncSummary): SyncMessage {
  if (synced === 0 && skipped === 0) {
    return { status: "warning", message: "Det finns inga aktiva sökprofiler." };
  }

  const saved = results.reduce((total, result) => total + result.saved, 0);
  const failed = results.filter((result) => result.error !== null).length;
  const parts = [
    `${synced} ${synced === 1 ? "profil" : "profiler"} synkade`,
    `${saved} jobb sparade`,
    failed > 0 ? `${failed} fel` : null,
    skipped > 0 ? `${skipped} väntar till nästa körning` : null,
  ].filter(Boolean);

  return {
    status: failed > 0 || skipped > 0 ? "warning" : "success",
    message: `${parts.join(", ")}.`,
  };
}
