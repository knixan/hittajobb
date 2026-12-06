export const JOB_SOURCE_SLUGS = [
  "platsbanken",
  "itjobb",
  "teamtailor",
  "kommun",
  "careergrain",
] as const;

export const JOB_SOURCE_OPTIONS = [
  {
    slug: "platsbanken",
    label: "Platsbanken",
    name: "Platsbanken",
    baseUrl: "https://arbetsformedlingen.se/platsbanken/annonser",
    kind: "API",
  },
  {
    slug: "itjobb",
    label: "ITjobb.se",
    name: "ITjobb.se",
    baseUrl: "https://itjobb.se",
    kind: "SCRAPER",
  },
  {
    slug: "teamtailor",
    // Bara tre fasta bolag, inte alla Teamtailor-sidor (se TEAMTAILOR_SITES).
    label: "Konsultbolag (Job Solution, Nexer, Ants)",
    name: "Konsultbolag (Job Solution, Nexer, Ants)",
    baseUrl: "https://www.teamtailor.com",
    kind: "SCRAPER",
  },
  {
    slug: "kommun",
    label: "Kommunala jobb",
    name: "Kommunala jobbsidor",
    baseUrl: "https://malmo.se/ledigajobb",
    kind: "SCRAPER",
  },
  {
    slug: "careergrain",
    label: "Sogeti / Capgemini",
    name: "Sogeti / Capgemini",
    baseUrl: "https://www.sogeti.se/karriar/lediga-jobb/",
    kind: "API",
  },
] as const;

export const WORKPLACE_TYPE_OPTIONS = [
  ["REMOTE", "Distans"],
  ["HYBRID", "Hybrid"],
  ["ONSITE", "På plats"],
] as const;

const WORKPLACE_LOCATION_PATTERN =
  /^(?:remote|fully remote|distans|på distans|distansarbete|hybrid|hemifrån|work from home)$/iu;

/** Sant om en "plats" egentligen är en arbetsform, t.ex. Remote eller Distans. */
export function isWorkplaceLocation(value: string) {
  return WORKPLACE_LOCATION_PATTERN.test(value.trim());
}

export type JobSourceSlug = (typeof JOB_SOURCE_SLUGS)[number];

export function getJobSource(slug: JobSourceSlug) {
  return JOB_SOURCE_OPTIONS.find((source) => source.slug === slug)!;
}
