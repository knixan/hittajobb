import type { CountyName } from "@/integrations/shared/counties";

export type MunicipalSite = {
  slug: string;
  name: string;
  /** Kommunen, eller länet för en region. Sparas som annonsens ort. */
  location: string;
  regions: readonly string[];
  url: string;
  listingUrls?: readonly string[];
  /** Standard är KOMMUN. En region väljs för alla orter i `county`. */
  kind?: "KOMMUN" | "REGION";
  county?: CountyName;
  /**
   * Annonsernas adresser (sökväg + query) på sajtens egen domän. Behövs när
   * jobbsidan också länkar till informationssidor under samma sökväg.
   */
  jobUrlPattern?: RegExp;
};

export const MUNICIPAL_SITES = [
  {
    slug: "malmo",
    name: "Malmö stad",
    location: "Malmö",
    regions: ["Skåne"],
    url: "https://malmo.se/ledigajobb",
  },
  {
    slug: "helsingborg",
    name: "Helsingborgs stad",
    location: "Helsingborg",
    regions: ["Skåne"],
    url: "https://helsingborg.se/lediga-jobb/",
  },
  {
    slug: "lund",
    name: "Lunds kommun",
    location: "Lund",
    regions: ["Skåne"],
    url: "https://lund.se/arbete-och-lediga-jobb/lediga-jobb",
  },
  {
    slug: "mjolby",
    name: "Mjölby kommun",
    location: "Mjölby",
    regions: ["Östergötland"],
    url: "https://www.mjolby.se/jobb-och-foretagande/jobb-och-praktik/lediga-jobb",
  },
  {
    slug: "linkoping",
    name: "Linköpings kommun",
    location: "Linköping",
    regions: ["Östergötland"],
    url: "https://www.linkoping.se/arbete-och-lediga-jobb/lediga-jobb",
  },
  {
    slug: "norrkoping",
    name: "Norrköpings kommun",
    location: "Norrköping",
    regions: ["Östergötland"],
    url: "https://norrkoping.se/jobba-hos-oss/sok-jobb/lediga-jobb",
    listingUrls: [
      "https://norrkoping.se/jobba-hos-oss/sok-jobb/lediga-jobb---nya-rekryteringsverktyget",
      "https://norrkoping.se/jobba-hos-oss/sok-jobb/lediga-jobb---tidigare-rekryteringsverktyg",
    ],
  },
  {
    slug: "orebro",
    name: "Örebro kommun",
    location: "Örebro",
    regions: ["Örebro län"],
    url: "https://extra.orebro.se/jobb/ledigajobb.4.4d3d64e3177db55b1662c658.html",
  },
  {
    slug: "hallsberg",
    name: "Hallsbergs kommun",
    location: "Hallsberg",
    regions: ["Örebro län"],
    url: "https://www.hallsberg.se/arbete-och-naringsliv/jobb-och-praktik/sok-lediga-jobb.html",
  },
  {
    slug: "askersund",
    name: "Askersunds kommun",
    location: "Askersund",
    regions: ["Örebro län"],
    url: "https://www.askersund.se/naringsliv--arbete/arbeta-hos-askersunds-kommun/lediga-jobb-i-kommunen",
  },
  {
    slug: "kumla",
    name: "Kumla kommun",
    location: "Kumla",
    regions: ["Örebro län"],
    url: "https://www.kumla.se/naringsliv-och-arbetsmarknad/jobba-hos-oss/lediga-jobb.html",
    listingUrls: [
      "https://recruit.visma.com/External/OJCustomer3/AssignmentList.aspx?guidExtSoftware=5e08dfb3-aa40-4c77-8a5e-ad23cda7529b",
    ],
  },
  {
    slug: "laxa",
    name: "Laxå kommun",
    location: "Laxå",
    regions: ["Örebro län"],
    url: "https://www.laxa.se/Naringsliv-och-arbete/Naringsliv/Lediga-tjanster.html",
    listingUrls: [
      "https://laxakommun.varbi.com/se/what:iframe/template:default/",
    ],
  },
  {
    slug: "uppsala",
    name: "Uppsala kommun",
    location: "Uppsala",
    regions: ["Uppsala län"],
    url: "https://www.uppsala.se/jobb/lediga-jobb/",
  },
  {
    slug: "landskrona",
    name: "Landskrona stad",
    location: "Landskrona",
    regions: ["Skåne"],
    url: "https://www.landskrona.se/jobb/",
  },
  // Tillagda 2026-12-07 (#60). robots.txt tillåter jobbsidorna och ingen av
  // dem har en Content-Signal.
  {
    slug: "kalmar",
    name: "Kalmar kommun",
    location: "Kalmar",
    regions: ["Kalmar län"],
    url: "https://kalmar.se/naringsliv-och-arbete/arbetsmarknad/jobba-hos-oss/lediga-jobb.html",
    jobUrlPattern: /\/lediga-jobbinformation\.html\?guid=[0-9a-f-]{36}$/i,
  },
  {
    // Visma Recruit-annonserna ligger som JSON i sidan (Sitevision).
    slug: "lulea",
    name: "Luleå kommun",
    location: "Luleå",
    regions: ["Norrbottens län"],
    url: "https://www.lulea.se/arbete--karriar/lediga-jobb.html",
    // Inga annonser på egna domänen, bara informationssidor.
    jobUrlPattern: /(?!)/,
  },
  {
    slug: "region-sormland",
    name: "Region Sörmland",
    location: "Södermanlands län",
    regions: [],
    kind: "REGION",
    county: "Södermanlands län",
    url: "https://regionsormland.se/jobb-och-utbildning/lediga-jobb/Search/",
    jobUrlPattern: /^\/jobb-och-utbildning\/lediga-jobb\/jobb\/\?id=\d+/,
  },
  {
    slug: "region-jonkoping",
    name: "Region Jönköpings län",
    location: "Jönköpings län",
    regions: [],
    kind: "REGION",
    county: "Jönköpings län",
    url: "https://www.rjl.se/jobb-och-karriar/Lediga-jobb/",
    jobUrlPattern: /^\/jobb-och-karriar\/lediga-jobb\/details\?jobid=\d+$/i,
  },
  {
    slug: "region-kronoberg",
    name: "Region Kronoberg",
    location: "Kronobergs län",
    regions: [],
    kind: "REGION",
    county: "Kronobergs län",
    url: "https://www.regionkronoberg.se/jobb-och-utbildning/lediga-jobb/",
    jobUrlPattern:
      /^\/jobb-och-utbildning\/lediga-jobb\/lediga-jobb\/[^/?#]+\/?$/,
  },
  {
    slug: "region-gavleborg",
    name: "Region Gävleborg",
    location: "Gävleborgs län",
    regions: [],
    kind: "REGION",
    county: "Gävleborgs län",
    url: "https://www.regiongavleborg.se/jobb-och-utbildning/lediga-jobb/",
    jobUrlPattern: /^\/jobb-och-utbildning\/lediga-jobb\/\d+\/?$/,
  },
] as const satisfies readonly MunicipalSite[];
