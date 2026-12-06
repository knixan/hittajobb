/**
 * Sveriges 21 län och deras 290 kommuner. Används för att hitta rätt region
 * när en sökprofil anger en ort, t.ex. Borås → Västra Götalands län.
 */
export const COUNTIES = [
  {
    name: "Stockholms län",
    municipalities: [
      "Botkyrka",
      "Danderyd",
      "Ekerö",
      "Haninge",
      "Huddinge",
      "Järfälla",
      "Lidingö",
      "Nacka",
      "Norrtälje",
      "Nykvarn",
      "Nynäshamn",
      "Salem",
      "Sigtuna",
      "Sollentuna",
      "Solna",
      "Stockholm",
      "Sundbyberg",
      "Södertälje",
      "Tyresö",
      "Täby",
      "Upplands Väsby",
      "Upplands-Bro",
      "Vallentuna",
      "Vaxholm",
      "Värmdö",
      "Österåker",
    ],
  },
  {
    name: "Uppsala län",
    municipalities: [
      "Enköping",
      "Heby",
      "Håbo",
      "Knivsta",
      "Tierp",
      "Uppsala",
      "Älvkarleby",
      "Östhammar",
    ],
  },
  {
    name: "Södermanlands län",
    municipalities: [
      "Eskilstuna",
      "Flen",
      "Gnesta",
      "Katrineholm",
      "Nyköping",
      "Oxelösund",
      "Strängnäs",
      "Trosa",
      "Vingåker",
    ],
  },
  {
    name: "Östergötlands län",
    municipalities: [
      "Boxholm",
      "Finspång",
      "Kinda",
      "Linköping",
      "Mjölby",
      "Motala",
      "Norrköping",
      "Söderköping",
      "Vadstena",
      "Valdemarsvik",
      "Ydre",
      "Åtvidaberg",
      "Ödeshög",
    ],
  },
  {
    name: "Jönköpings län",
    municipalities: [
      "Aneby",
      "Eksjö",
      "Gislaved",
      "Gnosjö",
      "Habo",
      "Jönköping",
      "Mullsjö",
      "Nässjö",
      "Sävsjö",
      "Tranås",
      "Vaggeryd",
      "Vetlanda",
      "Värnamo",
    ],
  },
  {
    name: "Kronobergs län",
    municipalities: [
      "Alvesta",
      "Lessebo",
      "Ljungby",
      "Markaryd",
      "Tingsryd",
      "Uppvidinge",
      "Växjö",
      "Älmhult",
    ],
  },
  {
    name: "Kalmar län",
    municipalities: [
      "Borgholm",
      "Emmaboda",
      "Hultsfred",
      "Högsby",
      "Kalmar",
      "Mönsterås",
      "Mörbylånga",
      "Nybro",
      "Oskarshamn",
      "Torsås",
      "Vimmerby",
      "Västervik",
    ],
  },
  { name: "Gotlands län", municipalities: ["Gotland"] },
  {
    name: "Blekinge län",
    municipalities: [
      "Karlshamn",
      "Karlskrona",
      "Olofström",
      "Ronneby",
      "Sölvesborg",
    ],
  },
  {
    name: "Skåne län",
    municipalities: [
      "Bjuv",
      "Bromölla",
      "Burlöv",
      "Båstad",
      "Eslöv",
      "Helsingborg",
      "Hässleholm",
      "Höganäs",
      "Hörby",
      "Höör",
      "Klippan",
      "Kristianstad",
      "Kävlinge",
      "Landskrona",
      "Lomma",
      "Lund",
      "Malmö",
      "Osby",
      "Perstorp",
      "Simrishamn",
      "Sjöbo",
      "Skurup",
      "Staffanstorp",
      "Svalöv",
      "Svedala",
      "Tomelilla",
      "Trelleborg",
      "Vellinge",
      "Ystad",
      "Åstorp",
      "Ängelholm",
      "Örkelljunga",
      "Östra Göinge",
    ],
  },
  {
    name: "Hallands län",
    municipalities: [
      "Falkenberg",
      "Halmstad",
      "Hylte",
      "Kungsbacka",
      "Laholm",
      "Varberg",
    ],
  },
  {
    name: "Västra Götalands län",
    municipalities: [
      "Ale",
      "Alingsås",
      "Bengtsfors",
      "Bollebygd",
      "Borås",
      "Dals-Ed",
      "Essunga",
      "Falköping",
      "Färgelanda",
      "Grästorp",
      "Gullspång",
      "Göteborg",
      "Götene",
      "Herrljunga",
      "Hjo",
      "Härryda",
      "Karlsborg",
      "Kungälv",
      "Lerum",
      "Lidköping",
      "Lilla Edet",
      "Lysekil",
      "Mariestad",
      "Mark",
      "Mellerud",
      "Munkedal",
      "Mölndal",
      "Orust",
      "Partille",
      "Skara",
      "Skövde",
      "Sotenäs",
      "Stenungsund",
      "Strömstad",
      "Svenljunga",
      "Tanum",
      "Tibro",
      "Tidaholm",
      "Tjörn",
      "Tranemo",
      "Trollhättan",
      "Töreboda",
      "Uddevalla",
      "Ulricehamn",
      "Vara",
      "Vårgårda",
      "Vänersborg",
      "Åmål",
      "Öckerö",
    ],
  },
  {
    name: "Värmlands län",
    municipalities: [
      "Arvika",
      "Eda",
      "Filipstad",
      "Forshaga",
      "Grums",
      "Hagfors",
      "Hammarö",
      "Karlstad",
      "Kil",
      "Kristinehamn",
      "Munkfors",
      "Storfors",
      "Sunne",
      "Säffle",
      "Torsby",
      "Årjäng",
    ],
  },
  {
    name: "Örebro län",
    municipalities: [
      "Askersund",
      "Degerfors",
      "Hallsberg",
      "Hällefors",
      "Karlskoga",
      "Kumla",
      "Laxå",
      "Lekeberg",
      "Lindesberg",
      "Ljusnarsberg",
      "Nora",
      "Örebro",
    ],
  },
  {
    name: "Västmanlands län",
    municipalities: [
      "Arboga",
      "Fagersta",
      "Hallstahammar",
      "Kungsör",
      "Köping",
      "Norberg",
      "Sala",
      "Skinnskatteberg",
      "Surahammar",
      "Västerås",
    ],
  },
  {
    name: "Dalarnas län",
    municipalities: [
      "Avesta",
      "Borlänge",
      "Falun",
      "Gagnef",
      "Hedemora",
      "Leksand",
      "Ludvika",
      "Malung-Sälen",
      "Mora",
      "Orsa",
      "Rättvik",
      "Smedjebacken",
      "Säter",
      "Vansbro",
      "Älvdalen",
    ],
  },
  {
    name: "Gävleborgs län",
    municipalities: [
      "Bollnäs",
      "Gävle",
      "Hofors",
      "Hudiksvall",
      "Ljusdal",
      "Nordanstig",
      "Ockelbo",
      "Ovanåker",
      "Sandviken",
      "Söderhamn",
    ],
  },
  {
    name: "Västernorrlands län",
    municipalities: [
      "Härnösand",
      "Kramfors",
      "Sollefteå",
      "Sundsvall",
      "Timrå",
      "Ånge",
      "Örnsköldsvik",
    ],
  },
  {
    name: "Jämtlands län",
    municipalities: [
      "Berg",
      "Bräcke",
      "Härjedalen",
      "Krokom",
      "Ragunda",
      "Strömsund",
      "Åre",
      "Östersund",
    ],
  },
  {
    name: "Västerbottens län",
    municipalities: [
      "Bjurholm",
      "Dorotea",
      "Lycksele",
      "Malå",
      "Nordmaling",
      "Norsjö",
      "Robertsfors",
      "Skellefteå",
      "Sorsele",
      "Storuman",
      "Umeå",
      "Vilhelmina",
      "Vindeln",
      "Vännäs",
      "Åsele",
    ],
  },
  {
    name: "Norrbottens län",
    municipalities: [
      "Arjeplog",
      "Arvidsjaur",
      "Boden",
      "Gällivare",
      "Haparanda",
      "Jokkmokk",
      "Kalix",
      "Kiruna",
      "Luleå",
      "Pajala",
      "Piteå",
      "Älvsbyn",
      "Överkalix",
      "Övertorneå",
    ],
  },
] as const;

export type CountyName = (typeof COUNTIES)[number]["name"];

/** Gemener utan accenter: "Västra Götalands län" → "vastra gotalands lan". */
export function normalizePlace(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("sv-SE")
    .replace(/\s+/g, " ")
    .trim();
}

/** "Västra Götalands län" → "vastra gotaland", "Skåne län" → "skane". */
function countyStem(name: string) {
  return normalizePlace(name).replace(/ lan$/, "").replace(/s$/, "");
}

/** Vardagsnamn som inte följer länets namn. */
const COUNTY_ALIASES: Record<string, string> = {
  sormland: "Södermanlands län",
  "jamtland harjedalen": "Jämtlands län",
};

/**
 * Sant om orten är länets eget namn, med eller utan "län" och genitiv-s:
 * "Västra Götaland", "Stockholms län", "Skåne". "Stockholm", "Uppsala",
 * "Kalmar" och "Örebro" är både kommun och län och räknas som länet.
 */
export function namesCounty(place: string, county: string) {
  const normalized = normalizePlace(place);
  const stem = countyStem(county);
  return (
    COUNTY_ALIASES[normalized] === county ||
    normalized === normalizePlace(county) ||
    normalized === stem ||
    normalized === `${stem}s`
  );
}

/**
 * Länen som en ort pekar på: länets namn (se `namesCounty`) eller en kommun i
 * länet ("Borås", "Kiruna"). Okänd ort ger inget län.
 */
export function countiesForPlace(place: string): CountyName[] {
  const normalized = normalizePlace(place);
  if (normalized.length < 2) return [];
  return COUNTIES.filter(
    (county) =>
      namesCounty(place, county.name) ||
      county.municipalities.some(
        (municipality) => normalizePlace(municipality) === normalized,
      ),
  ).map((county) => county.name);
}
