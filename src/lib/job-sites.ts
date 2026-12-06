/** Fasta länkar på fliken Övriga jobbsidor. Syns för alla och går inte att ta bort. */
export const defaultJobSites = [
  { name: "LinkedIn", url: "https://www.linkedin.com/jobs/" },
  { name: "Rootr", url: "https://tech.rootr.se/jobs" },
  { name: "Indeed", url: "https://se.indeed.com/" },
  { name: "TNG", url: "https://www.tng.se/lediga-jobb/" },
  {
    name: "Wise IT",
    url: "https://www.wise.se/specialistomraden/it/lediga-jobb/",
  },
  { name: "Academic Work", url: "https://www.academicwork.se/lediga-jobb" },
] as const;

/** Värdnamnet utan www, t.ex. "se.indeed.com". Tom sträng om länken inte går att tolka. */
export function displayHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}
