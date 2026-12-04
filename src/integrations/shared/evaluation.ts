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

type EvaluationProfile = {
  excludedTerms: string[];
  maxExperienceYears: number | null;
};

type EvaluationHit = {
  title: string;
  description: string | null;
};

/**
 * Utvärderar om en träff ska exkluderas baserat på profilens exkluderingsvillkor.
 * Returnerar `excluded: true` med skäl om träffen matchar ett villkor.
 */
export function evaluateHit(
  profile: EvaluationProfile,
  hit: EvaluationHit,
  reason: string,
) {
  const text = `${hit.title}\n${hit.description ?? ""}`.toLocaleLowerCase(
    "sv-SE",
  );
  const lowerExcluded = profile.excludedTerms.map((t) =>
    t.toLocaleLowerCase("sv-SE"),
  );
  const excludedTerm = profile.excludedTerms.find((_, i) =>
    text.includes(lowerExcluded[i]!),
  );
  if (excludedTerm) {
    return {
      excluded: true,
      reasons: [`Exkluderad: annonsen innehåller "${excludedTerm}".`],
    };
  }

  const experience = extractHighestExperienceRequirement(text);
  if (
    profile.maxExperienceYears !== null &&
    experience !== null &&
    experience > profile.maxExperienceYears
  ) {
    return {
      excluded: true,
      reasons: [
        `Exkluderad: annonsen kräver ${experience} års erfarenhet, över profilens gräns ${profile.maxExperienceYears}.`,
      ],
    };
  }

  return { excluded: false, reasons: [reason] };
}
