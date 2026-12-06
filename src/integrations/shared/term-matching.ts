/**
 * Ord som betyder samma sak i jobbtitlar, på svenska och engelska. Ett ord kan
 * finnas i flera grupper ("engineer" är både utvecklare och ingenjör).
 */
const SYNONYM_GROUPS: string[][] = [
  ["utvecklare", "developer", "engineer", "programmerare", "programmer"],
  ["ingenjör", "engineer"],
  ["arkitekt", "architect"],
  ["testare", "tester", "qa"],
  ["konsult", "consultant"],
  ["ledare", "manager", "lead", "leader"],
  ["chef", "manager", "head"],
  ["analytiker", "analyst"],
  ["tekniker", "technician"],
  ["administratör", "administrator"],
  ["designer", "designer"],
  ["säljare", "sales"],
  ["projekt", "project"],
  ["webb", "web"],
  ["mjukvaru", "software"],
  ["säkerhets", "security"],
  ["system", "system", "systems"],
];

/** Efterled som skiljs från förledet i sammansatta titlar. */
const COMPOUND_SUFFIXES = [
  "utvecklare",
  "ingenjör",
  "arkitekt",
  "testare",
  "konsult",
  "ledare",
  "chef",
  "analytiker",
  "tekniker",
  "administratör",
  "designer",
  "säljare",
];

function normalize(value: string) {
  return value.toLocaleLowerCase("sv-SE").trim();
}

function synonymsOf(word: string) {
  const alternatives = new Set([word]);
  for (const group of SYNONYM_GROUPS) {
    if (group.includes(word))
      for (const synonym of group) alternatives.add(synonym);
  }
  return [...alternatives];
}

/** "frontendutvecklare" → ["frontend", "utvecklare"]. Andra ord lämnas hela. */
function splitCompound(word: string) {
  for (const suffix of COMPOUND_SUFFIXES) {
    if (word.length - suffix.length >= 2 && word.endsWith(suffix)) {
      const prefix = word.slice(0, -suffix.length).replace(/-$/, "");
      return [prefix, suffix];
    }
  }
  return [word];
}

/** Varje del av termen med sina alternativ. Alla delar måste finnas i texten. */
function termParts(term: string) {
  return normalize(term)
    .split(/[\s/,]+|-(?=\p{L})/u)
    .filter(Boolean)
    .flatMap(splitCompound)
    .map(synonymsOf);
}

/**
 * Ordet eller dess plural på -or i texten: "undersköterska" hittar
 * "Undersköterskor till hemtjänsten". Båda ska vara i gemener.
 */
export function includesWordForm(text: string, word: string) {
  if (text.includes(word)) return true;
  return (
    word.length > 5 &&
    word.endsWith("a") &&
    text.includes(`${word.slice(0, -1)}or`)
  );
}

/**
 * Långa ord räcker som delsträng ("utvecklare" i "frontendutvecklare"). Ord på
 * fyra tecken måste börja ett ord ("java", "webb") och kortare ord måste stå
 * för sig själva ("qa" ska inte hitta "Qatar").
 */
function containsWord(text: string, word: string) {
  if (word.length > 4) return includesWordForm(text, word);
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const end = word.length <= 3 ? "(?![\\p{L}\\p{N}])" : "";
  return new RegExp(`(?:^|[^\\p{L}\\p{N}])${escaped}${end}`, "u").test(text);
}

/**
 * Sant om termen finns i texten, exakt eller med synonymer och sammansatta
 * ord: rollen "Frontendutvecklare" hittar titeln "Frontend Developer" och
 * "Senior frontend-utvecklare".
 */
export function termMatches(term: string, text: string) {
  const normalizedTerm = normalize(term);
  if (!normalizedTerm) return false;
  const normalizedText = normalize(text);
  if (normalizedText.includes(normalizedTerm)) return true;

  const parts = termParts(normalizedTerm);
  return (
    parts.length > 0 &&
    parts.every((alternatives) =>
      alternatives.some((word) => containsWord(normalizedText, word)),
    )
  );
}
