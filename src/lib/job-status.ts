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
