import type { CountyName } from "@/integrations/shared/counties";

export type VarbiEmployer = {
  /** Kunden i Varbi: <customer>.varbi.com. */
  customer: string;
  name: string;
  kind: "KOMMUN" | "REGION";
  county: CountyName;
  /** Kommunens namn, för att matcha profilens ort. Saknas för regioner. */
  municipality?: string;
};

/**
 * Kommuner och regioner med ett publikt RSS-flöde hos Varbi (provade
 * 2026-12-06). Region Skåne saknas: sajten blockerar vår hämtning.
 */
export const VARBI_EMPLOYERS = [
  {
    customer: "stockholmsstad",
    name: "Stockholms stad",
    kind: "KOMMUN",
    county: "Stockholms län",
    municipality: "Stockholm",
  },
  {
    customer: "goteborgsstad",
    name: "Göteborgs stad",
    kind: "KOMMUN",
    county: "Västra Götalands län",
    municipality: "Göteborg",
  },
  {
    customer: "jonkoping",
    name: "Jönköpings kommun",
    kind: "KOMMUN",
    county: "Jönköpings län",
    municipality: "Jönköping",
  },
  {
    customer: "vasteras",
    name: "Västerås stad",
    kind: "KOMMUN",
    county: "Västmanlands län",
    municipality: "Västerås",
  },
  {
    customer: "umea",
    name: "Umeå kommun",
    kind: "KOMMUN",
    county: "Västerbottens län",
    municipality: "Umeå",
  },
  {
    customer: "halmstad",
    name: "Halmstads kommun",
    kind: "KOMMUN",
    county: "Hallands län",
    municipality: "Halmstad",
  },
  {
    customer: "karlstad",
    name: "Karlstads kommun",
    kind: "KOMMUN",
    county: "Värmlands län",
    municipality: "Karlstad",
  },
  {
    customer: "sundsvall",
    name: "Sundsvalls kommun",
    kind: "KOMMUN",
    county: "Västernorrlands län",
    municipality: "Sundsvall",
  },
  {
    customer: "nacka",
    name: "Nacka kommun",
    kind: "KOMMUN",
    county: "Stockholms län",
    municipality: "Nacka",
  },
  {
    customer: "botkyrka",
    name: "Botkyrka kommun",
    kind: "KOMMUN",
    county: "Stockholms län",
    municipality: "Botkyrka",
  },
  {
    customer: "haninge",
    name: "Haninge kommun",
    kind: "KOMMUN",
    county: "Stockholms län",
    municipality: "Haninge",
  },
  {
    customer: "kungsbacka",
    name: "Kungsbacka kommun",
    kind: "KOMMUN",
    county: "Hallands län",
    municipality: "Kungsbacka",
  },
  {
    customer: "solna",
    name: "Solna stad",
    kind: "KOMMUN",
    county: "Stockholms län",
    municipality: "Solna",
  },
  {
    customer: "trollhattan",
    name: "Trollhättans stad",
    kind: "KOMMUN",
    county: "Västra Götalands län",
    municipality: "Trollhättan",
  },
  {
    customer: "sollentuna",
    name: "Sollentuna kommun",
    kind: "KOMMUN",
    county: "Stockholms län",
    municipality: "Sollentuna",
  },
  {
    customer: "regionstockholm",
    name: "Region Stockholm",
    kind: "REGION",
    county: "Stockholms län",
  },
  {
    customer: "vgregion",
    name: "Västra Götalandsregionen",
    kind: "REGION",
    county: "Västra Götalands län",
  },
  {
    customer: "regionostergotland",
    name: "Region Östergötland",
    kind: "REGION",
    county: "Östergötlands län",
  },
  {
    customer: "regionvarmland",
    name: "Region Värmland",
    kind: "REGION",
    county: "Värmlands län",
  },
  {
    customer: "regionkalmar",
    name: "Region Kalmar län",
    kind: "REGION",
    county: "Kalmar län",
  },
  {
    customer: "regiongotland",
    name: "Region Gotland",
    kind: "REGION",
    county: "Gotlands län",
  },
  {
    customer: "regionblekinge",
    name: "Region Blekinge",
    kind: "REGION",
    county: "Blekinge län",
  },
  {
    customer: "regionhalland",
    name: "Region Halland",
    kind: "REGION",
    county: "Hallands län",
  },
  {
    customer: "norrbotten",
    name: "Region Norrbotten",
    kind: "REGION",
    county: "Norrbottens län",
  },
] as const satisfies readonly VarbiEmployer[];
