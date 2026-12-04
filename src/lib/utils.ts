export { cn } from "cn";

/** Datum och tid på svenska, t.ex. "5 dec. 2026 09:30". */
export function formatDateTime(value: Date) {
  return new Intl.DateTimeFormat("sv-SE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Stockholm",
  }).format(value);
}
