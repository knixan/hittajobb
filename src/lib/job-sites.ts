/** Fasta länkar på fliken Övriga jobbsidor. Syns för alla och går inte att ta bort. */
export const defaultJobSites = [
  { name: "LinkedIn", url: "https://www.linkedin.com/jobs/" },
  { name: "Rootr", url: "https://tech.rootr.se/jobs" },
  { name: "Indeed", url: "https://se.indeed.com/" },
] as const;

/** Värdnamnet utan www, t.ex. "se.indeed.com". Tom sträng om länken inte går att tolka. */
export function displayHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}
