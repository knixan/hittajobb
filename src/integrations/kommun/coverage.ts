import { MUNICIPAL_SITES } from "@/integrations/kommun/sites";
import { VARBI_EMPLOYERS } from "@/integrations/varbi/employers";

const byName = (a: string, b: string) => a.localeCompare(b, "sv-SE");

/** Kommunerna som källan "Kommuner och regioner" söker hos, i bokstavsordning. */
export const COVERED_MUNICIPALITIES = [
  ...MUNICIPAL_SITES.map((site) => site.location),
  ...VARBI_EMPLOYERS.flatMap((employer) =>
    employer.kind === "KOMMUN" ? [employer.municipality] : [],
  ),
].sort(byName);

/** Regionerna med kort namn: "Västra Götalandsregionen" → "Västra Götaland". */
export const COVERED_REGIONS = VARBI_EMPLOYERS.flatMap((employer) =>
  employer.kind === "REGION"
    ? [employer.name.replace(/^Region /, "").replace(/sregionen$/, "")]
    : [],
).sort(byName);
