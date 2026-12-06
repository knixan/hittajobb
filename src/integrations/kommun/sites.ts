export type MunicipalSite = {
  slug: string;
  name: string;
  location: string;
  regions: readonly string[];
  url: string;
  listingUrls?: readonly string[];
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
] as const satisfies readonly MunicipalSite[];
