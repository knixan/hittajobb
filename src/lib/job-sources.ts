export const JOB_SOURCE_SLUGS = [
  "platsbanken",
  "itjobb",
  "teamtailor",
  "kommun",
  "vakanser",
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
    label: "Teamtailor-sidor",
    name: "Teamtailor-karriärsidor",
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
    slug: "vakanser",
    label: "Vakanser.se",
    name: "Vakanser.se",
    baseUrl: "https://vakanser.se",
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

export type JobSourceSlug = (typeof JOB_SOURCE_SLUGS)[number];

export function getJobSource(slug: JobSourceSlug) {
  return JOB_SOURCE_OPTIONS.find((source) => source.slug === slug)!;
}
