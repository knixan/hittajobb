import { termMatches } from "@/integrations/shared/term-matching";
import { isWorkplaceLocation } from "@/lib/job-sources";

/** Hittar det högsta erfarenhetskravet i en text (svenska och engelska). */
export function extractHighestExperienceRequirement(text: string) {
  const patterns = [
    /(\d{1,2})\s*(?:\+\s*)?år(?:s)?\s+(?:relevant\s+)?(?:arbetslivs)?erfarenhet/giu,
    /(\d{1,2})\s*(?:\+\s*)?years?(?:\s+of)?\s+(?:relevant\s+)?experience/giu,
  ];
  const values = patterns.flatMap((pattern) =>
    [...text.matchAll(pattern)].map((match) => Number(match[1])),
  );
  return values.length > 0 ? Math.max(...values) : null;
}

/** Profilens orter utan arbetsformer. Arbetsform styrs av kryssrutorna. */
export function searchLocations(locations: string[]) {
  return locations.filter((location) => !isWorkplaceLocation(location));
}

/**
 * Roller och nyckelord som förekommer i texten (skiftlägesokänsligt). Roller
 * matchas också mot titeln med synonymer, så rollen "Frontendutvecklare"
 * räknas för titeln "Frontend Developer".
 */
export function findMatchedTerms(
  profile: { roles: string[]; keywords: string[] },
  text: string,
  title = "",
) {
  const normalizedText = text.toLocaleLowerCase("sv-SE");
  const includes = (term: string) =>
    term.trim() !== "" &&
    normalizedText.includes(term.trim().toLocaleLowerCase("sv-SE"));
  const roles = profile.roles.filter(
    (role) => includes(role) || termMatches(role, title),
  );
  const keywords = profile.keywords.filter(includes);
  return { roles, keywords, score: roles.length * 2 + keywords.length };
}

/** Skäl som visas på jobbkortet: vilka roller och nyckelord som matchade. */
export function matchReasons(
  matched: { roles: string[]; keywords: string[] },
  fallback: string,
) {
  const reasons: string[] = [];
  if (matched.roles.length > 0) {
    reasons.push(`Matchande roller: ${matched.roles.join(", ")}.`);
  }
  if (matched.keywords.length > 0) {
    reasons.push(`Matchande nyckelord: ${matched.keywords.join(", ")}.`);
  }
  return reasons.length > 0 ? reasons : [fallback];
}

const WORKPLACE_LABELS: Record<string, string> = {
  REMOTE: "distans",
  HYBRID: "hybrid",
  ONSITE: "på plats",
};

type EvaluationProfile = {
  roles: string[];
  keywords: string[];
  workplaceTypes: string[];
  excludedTerms: string[];
  maxExperienceYears: number | null;
};

type EvaluationHit = {
  title: string;
  description: string | null;
  workplaceType?: string;
};

/**
 * Utvärderar om en träff ska exkluderas baserat på profilens villkor och
 * räknar ut en poäng för hur många roller och nyckelord som matchar.
 */
export function evaluateHit(
  profile: EvaluationProfile,
  hit: EvaluationHit,
  reason: string,
) {
  const text = `${hit.title}\n${hit.description ?? ""}`;
  const lowerText = text.toLocaleLowerCase("sv-SE");
  const matched = findMatchedTerms(profile, text, hit.title);
  const exclusions: string[] = [];

  const excludedTerm = profile.excludedTerms.find((term) =>
    lowerText.includes(term.toLocaleLowerCase("sv-SE")),
  );
  if (excludedTerm) {
    exclusions.push(`annonsen innehåller "${excludedTerm}"`);
  }

  const experience = extractHighestExperienceRequirement(lowerText);
  if (
    profile.maxExperienceYears !== null &&
    experience !== null &&
    experience > profile.maxExperienceYears
  ) {
    exclusions.push(
      `annonsen kräver ${experience} års erfarenhet, över profilens gräns ${profile.maxExperienceYears}`,
    );
  }

  const workplaceType = hit.workplaceType ?? "UNKNOWN";
  if (
    workplaceType !== "UNKNOWN" &&
    profile.workplaceTypes.length > 0 &&
    !profile.workplaceTypes.includes(workplaceType)
  ) {
    exclusions.push(
      `arbetsformen ${WORKPLACE_LABELS[workplaceType] ?? workplaceType} är inte vald`,
    );
  }

  if (exclusions.length > 0) {
    return {
      excluded: true,
      reasons: exclusions.map((exclusion) => `Exkluderad: ${exclusion}.`),
      keywordScore: 0,
    };
  }

  return {
    excluded: false,
    reasons: matchReasons(matched, reason),
    keywordScore: matched.score,
  };
}
