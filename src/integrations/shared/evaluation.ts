import { termMatches } from "@/integrations/shared/term-matching";
import { isWorkplaceLocation } from "@/lib/job-sources";

/** "3–8", "3 - 8", "1 till 3", "2 to 4": bara den första (lägsta) siffran fångas. */
const YEARS = String.raw`(?<!\d)(\d{1,2})(?:\s*(?:[-–—]|till|to)\s*\d{1,2})?`;

const EXPERIENCE_PATTERNS = [
  new RegExp(
    String.raw`${YEARS}\s*(?:\+\s*)?år(?:s)?\s+(?:relevant\s+)?(?:arbetslivs)?erfarenhet`,
    "giu",
  ),
  new RegExp(
    String.raw`${YEARS}\s*(?:\+\s*)?years?(?:\s+of)?\s+(?:relevant\s+)?experience`,
    "giu",
  ),
];

/** "Med över 20 års erfarenhet i branschen" handlar om företaget, inte om kravet. */
const ABOUT_THE_COMPANY =
  /^\s*(?:i|inom)\s+branschen|^\s*in\s+the\s+industry/iu;

/**
 * Hittar det högsta erfarenhetskravet i en text (svenska och engelska). Ett
 * spann räknas med den lägre siffran: "3–8 års erfarenhet" kräver 3 år.
 */
export function extractHighestExperienceRequirement(text: string) {
  const values = EXPERIENCE_PATTERNS.flatMap((pattern) =>
    [...text.matchAll(pattern)]
      .filter(
        (match) =>
          !ABOUT_THE_COMPANY.test(
            text.slice(match.index + match[0].length).slice(0, 30),
          ),
      )
      .map((match) => Number(match[1])),
  );
  return values.length > 0 ? Math.max(...values) : null;
}

/**
 * Första uteslutningsordet som finns i titeln. Bara titeln: i brödtexten står
 * "din chef" och "seniora kollegor" i helt vanliga annonser. Ord på fyra tecken
 * eller fler räcker som del av ett ord ("senior" i "Seniora", "chef" i
 * "Enhetschef"). Kortare ord måste stå för sig själva ("vd" ska inte hitta
 * "Avdelning").
 */
export function findExcludedTerm(terms: string[], title: string) {
  const normalizedTitle = title.toLocaleLowerCase("sv-SE");
  return terms.find((term) => {
    const normalizedTerm = term.trim().toLocaleLowerCase("sv-SE");
    if (!normalizedTerm) return false;
    if (normalizedTerm.length >= 4) {
      return normalizedTitle.includes(normalizedTerm);
    }
    const escaped = normalizedTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(
      `(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`,
      "u",
    ).test(normalizedTitle);
  });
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

/**
 * Skäl som visas på jobbkortet: vilka roller och nyckelord som matchade.
 * Matchade inget sparas inga skäl; "Hämtad från källan" säger inget.
 */
export function matchReasons(matched: { roles: string[]; keywords: string[] }) {
  const reasons: string[] = [];
  if (matched.roles.length > 0) {
    reasons.push(`Matchande roller: ${matched.roles.join(", ")}.`);
  }
  if (matched.keywords.length > 0) {
    reasons.push(`Matchande nyckelord: ${matched.keywords.join(", ")}.`);
  }
  return reasons;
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
export function evaluateHit(profile: EvaluationProfile, hit: EvaluationHit) {
  const text = `${hit.title}\n${hit.description ?? ""}`;
  const lowerText = text.toLocaleLowerCase("sv-SE");
  const matched = findMatchedTerms(profile, text, hit.title);
  const exclusions: string[] = [];

  const excludedTerm = findExcludedTerm(profile.excludedTerms, hit.title);
  if (excludedTerm) {
    exclusions.push(`titeln innehåller "${excludedTerm.trim()}"`);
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
    reasons: matchReasons(matched),
    keywordScore: matched.score,
  };
}
