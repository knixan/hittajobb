import type { Prisma } from "@/generated/prisma/client";

/**
 * Användarens status för ett jobb. "Ny" omfattar både olästa och lästa jobb;
 * Läst sätts automatiskt när annonsen öppnas.
 */
export const JOB_STATUS_OPTIONS = [
  { value: "UNREAD", label: "Ny" },
  { value: "INTERESTED", label: "Intressant" },
  { value: "APPLIED", label: "Sökt" },
  { value: "DISMISSED", label: "Inte aktuellt" },
] as const;

export type JobProgressValue =
  "UNREAD" | "READ" | "INTERESTED" | "APPLIED" | "DISMISSED";

/** Värdet i statusväljaren: ett läst jobb är fortfarande "Ny". */
export function statusSelectValue(progress: JobProgressValue) {
  return progress === "READ" ? "UNREAD" : progress;
}

export const STATUS_TABS = [
  { value: "new", label: "Nya" },
  { value: "interested", label: "Intressanta" },
  { value: "applied", label: "Sökta" },
  { value: "dismissed", label: "Inte aktuella" },
  { value: "excluded", label: "Exkluderade av filter" },
  { value: "removed", label: "Borttagna" },
] as const;

export type StatusTab = (typeof STATUS_TABS)[number]["value"];

/** Flik från URL:en. Gamla länkar (included, starred) fungerar fortfarande. */
export function parseStatusTab(value: string | undefined): StatusTab {
  if (value === "starred") return "interested";
  return STATUS_TABS.some((tab) => tab.value === value)
    ? (value as StatusTab)
    : "new";
}

/**
 * Vilka matchningar som hör till en flik. Borttagna jobb (hiddenAt) väljs i
 * dashboardMatchesWhere, så fliken Borttagna har inget statusvillkor: den
 * visar borttagna jobb oavsett status.
 */
export function statusTabWhere(tab: StatusTab): Prisma.JobMatchWhereInput {
  switch (tab) {
    case "removed":
      return {};
    case "interested":
      return { progress: "INTERESTED" };
    case "applied":
      return { progress: "APPLIED" };
    case "dismissed":
      return { progress: "DISMISSED" };
    case "excluded":
      return { filterExcluded: true, progress: { in: ["UNREAD", "READ"] } };
    case "new":
      return { filterExcluded: false, progress: { in: ["UNREAD", "READ"] } };
  }
}

/**
 * Fliken som en synlig (inte borttagen) matchning hamnar i. Samma regler som
 * statusTabWhere.
 */
export function statusTabOf(match: {
  progress: JobProgressValue;
  filterExcluded: boolean;
}): Exclude<StatusTab, "removed"> {
  switch (match.progress) {
    case "INTERESTED":
      return "interested";
    case "APPLIED":
      return "applied";
    case "DISMISSED":
      return "dismissed";
    default:
      return match.filterExcluded ? "excluded" : "new";
  }
}

/**
 * Jobb som Rensa listan döljer: de under Nya. Intressanta, sökta, inte
 * aktuella och filterexkluderade jobb ligger kvar.
 */
export const clearableMatchesWhere = {
  hiddenAt: null,
  ...statusTabWhere("new"),
} satisfies Prisma.JobMatchWhereInput;

/**
 * Färgen för varje status, enligt statustokens i globals.css. `text` färgar
 * etiketten, `badge` ger statusens bakgrund och text.
 */
export const STATUS_TONE = {
  new: { text: "text-status-new", badge: "bg-status-new-bg text-status-new" },
  interested: {
    text: "text-status-interested",
    badge: "bg-status-interested-bg text-status-interested",
  },
  applied: {
    text: "text-status-applied",
    badge: "bg-status-applied-bg text-status-applied",
  },
  dismissed: {
    text: "text-status-dismissed",
    badge: "bg-status-dismissed-bg text-status-dismissed",
  },
  excluded: {
    text: "text-status-excluded",
    badge: "bg-status-excluded-bg text-status-excluded",
  },
  removed: {
    text: "text-status-removed",
    badge: "bg-status-removed-bg text-status-removed",
  },
} as const satisfies Record<StatusTab, { text: string; badge: string }>;

/** Den aktiva sökprofilens färg. */
export const PROFILE_TONE = "bg-status-profile-bg text-status-profile";

/**
 * Statusbadgen på jobbkortet. Ett läst jobb får ingen badge: "Ny" betyder
 * att annonsen inte har öppnats.
 */
export function jobStatusBadge(
  progress: JobProgressValue,
): { label: string; className: string } | null {
  switch (progress) {
    case "UNREAD":
      return { label: "Ny", className: STATUS_TONE.new.badge };
    case "INTERESTED":
      return { label: "Intressant", className: STATUS_TONE.interested.badge };
    case "APPLIED":
      return { label: "Sökt", className: STATUS_TONE.applied.badge };
    case "DISMISSED":
      return { label: "Inte aktuellt", className: STATUS_TONE.dismissed.badge };
    case "READ":
      return null;
  }
}
