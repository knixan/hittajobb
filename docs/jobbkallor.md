# Jobbkällor i HittaJobb

Första genomgången 4 december 2026. JobSearch har uttryckligt licensstöd i
Arbetsförmedlingens katalog. Nio Teamtailor-sajter har fungerande RSS, däribland
de sex första kandidaterna i #17. Beslut om löpande användning av deras
annonsinnehåll behöver underlag per publicist. [#18](https://github.com/knixan/jobbsamlaren/issues/18) · [#17](https://github.com/knixan/jobbsamlaren/issues/17) · [#19](https://github.com/knixan/jobbsamlaren/issues/19)

## Bedömningsmall

Använd en post per publicist och kanal. Länka när flera tjänster levererar
samma annonser. Datera underlaget så att en ny granskning går att jämföra.

| Fält                             | Vad som ska dokumenteras                                                                                                                                                                                                                                                                                                                 |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Källa och täckning               | Publicist, rekryteringssystem, aktuell jobb-URL, geografi, yrken och överlapp med andra källor.                                                                                                                                                                                                                                          |
| Publik åtkomst                   | Vad en besökare kan läsa utan inloggning. Ange URL och datum.                                                                                                                                                                                                                                                                            |
| Teknisk åtkomst                  | API, RSS, XML, JSON-LD eller HTML. Notera nyckel eller avtal, sökning, paginering, stabilt ID, fält, gränser och hur avpublicering signaleras.                                                                                                                                                                                           |
| Regler för automatiserad åtkomst | Faktisk robots-URL och relevant regel för varje värd och sökväg, inklusive omdirigeringar. Notera eventuella maskinläsbara användningssignaler och begränsningar.                                                                                                                                                                        |
| Tillåten användning              | Dokumentera stöd i licens, villkor, avtal eller rättslig bedömning för automatisk hämtning, lokal matchning, lagring av metadata, lagring av text eller råsvar, sändning till Gemini och återpublicering. Sätt varje användning till styrkt, villkorad, oklar eller uttryckligen begränsad. Notera attribution, gallring och kontaktväg. |
| Beslut                           | Integrera, avvakta eller avstå. Ange risknivå, skäl, ungefärlig implementationskostnad och vilken uppgift som kan ändra beslutet. Dokumentera både aktuell användning och förslaget.                                                                                                                                                     |

Låg risk innebär tydliga villkor för det föreslagna dataflödet. Medelhög risk
innebär en avgränsad osäkerhet som kan redas ut, till exempel för
metadataåtkomst. Hög risk omfattar bland annat uttryckliga begränsningar,
oklar rätt till fulltext som redan sparas eller oklart stöd för överföring av
text till en extern modell.

Robotsregler anger hur en robot ska få tillgång till sökvägar. En separat
användningsbedömning gäller även vid HTTP 200, tillåtande robotsregler eller
officiellt dokumenterad teknisk åtkomst. Skilj webbplatsens villkor från
eventuella avtal för en särskild datakanal. [RFC 9309](https://www.rfc-editor.org/rfc/rfc9309)

## Dagens användning

Dashboarden visar titel, arbetsgivare, plats, källnamn, datum, användarstatus,
relevans, matchningsskäl och vissa klassificerade fält samt länken till
jobbet. Vid klassificering får Gemini upp till 12 000 tecken av annonsens
beskrivning när sådan text finns, tillsammans med bland annat titel,
arbetsgivare, plats och uppgifter från sökprofilen. Delad synk sparar ett
råfält med antingen källans rådata eller hela det normaliserade objektet.
Att ta bort en beskrivning ur det separata fältet räcker därför bara om
motsvarande text också tas bort ur råfältet.
[Dashboard](<../src/app/(app)/dashboard/page.tsx>) · [AI-klassificering](../src/services/ai/classify-job.ts) · [Delad synk](../src/integrations/shared/scraped-sync.ts)

| Källa                     | Publik och teknisk åtkomst                                                                                                                                                       | Användning, risk och beslut                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Platsbanken via JobSearch | API utan nyckel, paginerad sökning. Stickprov på sökvägen gav JSON med annons-ID, text, kontaktfält, original-URL och information om borttagning. API-värdens robotsfil gav 404. | **Integrera, låg risk för licensierad metadata.** Arbetsförmedlingen anger CC0 för JobSearch. Använd arbetsgivarnamn, källa och originallänk. Synken sparar både beskrivning och API-svar. Begränsa råfält och kontaktuppgifter efter behov. Bedöm personuppgifter samt Gemini-villkor före extern behandling. [JobSearch](https://data.jobtechdev.se/dataservice/jobsearch/) · [Synk](../src/integrations/platsbanken/sync.ts)                                                                                                           |
| ITjobb.se                 | Publik HTML-lista gav 200. Robotsfilen anger `Allow: /` för alla robotar. Integrationen tar med annonstitel och eventuell text från annonskort.                                  | **Avvakta, hög risk för dagens textflöde.** Integritetspolicyn handlar om personuppgifter. Stöd för löpande hämtning, textlagring, Gemini och återpublicering är oklart. Be publicisten precisera tillåten användning av metadata och utdrag, samt krav på attribution och gallring. [Jobblista](https://itjobb.se/lediga-jobb/webbutveckling) · [Robots](https://itjobb.se/robots.txt) · [Integritetspolicy](https://itjobb.se/privacy) · [Synk](../src/integrations/itjobb/sync.ts)                                                     |
| Teamtailor                | Dagens tre sajter har publika HTML-listor, JSON-LD på detaljsidor och fungerande RSS. Se publicistkontrollerna nedan.                                                            | **Avvakta, hög risk för dagens textflöde.** Insamlad beskrivning kan sparas och skickas till Gemini. RSS-dokumentationen och användningssignalerna ger stöd för fortsatt utredning. Källspecifika villkor för insamling, lagring, Gemini och återpublicering behöver styrkas. Föreslagen attribution är publicist och originallänk. [Dagens klient](../src/integrations/teamtailor/client.ts) · [Teamtailors RSS-guide](https://support.teamtailor.com/en/articles/11171756-rss-feed-how-to-guide)                                        |
| Kommunala jobbsidor       | Alla tolv konfigurerade kommunala startsidor gav 200. Koden extraherar annonslänkar och titlar från listor, ibland via en separat ATS-värd.                                      | **Avvakta, medelhög risk för metadata.** Spara och visa kommunnamn, titel, ort och originallänk där bedömningen stödjer det. Koden lagrar listmetadata och saknar annonstext för denna källa. En klassificering kan fortfarande skicka metadata till Gemini. Kontrollera källspecifika villkor, attribution och ATS-värd före fortsatt utbyggnad. Visma-listan för Kumla har en konkret robotsbegränsning, se nedan. [Sajter](../src/integrations/kommun/sites.ts) · [Klient](../src/integrations/kommun/client.ts)                       |
| Vakanser.se               | Integrationen fungerade inte och togs bort. Klienten finns kvar i git-historiken.                                                                                                | **Borttagen ur appen (december 2026).**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Sogeti via CareerGrain    | Karriärsidan är publik. Det använda JSON-API:et svarade 200 utan nyckel för Sogeti och levererade ansökningslänk, text och ID. API-värdens robotsfil gav 404.                    | **Avvakta, hög risk.** Sogetis webbplatsvillkor begränsar återanvändning. Ett eventuellt separat tillstånd för CareerGrain-flödet behöver bekräfta insamling, lagring, Gemini, visning och attribution. Koden sparar hela API-objektet och en separat beskrivning. [Karriärsida](https://www.sogeti.se/karriar/lediga-jobb/) · [Robots](https://www.sogeti.se/robots.txt) · [Sogetis villkor](https://www.sogeti.se/anvandarvillkor/) · [Klient](../src/integrations/careergrain/client.ts)                                               |
| Capgemini via CareerGrain | Samma API svarade 200 utan nyckel för Capgemini. Karriärsidan och API-värden har egna robotsfiler.                                                                               | **Avvakta, hög risk.** Capgeminis webbplatsvillkor kräver i allmänhet skriftligt medgivande för annan användning än den personliga, icke-kommersiella kopiering de beskriver. Utred villkor på den faktiska datakanalen. Samma behov av besked som för Sogeti. [Karriärsida](https://www.capgemini.com/careers/join-capgemini/job-search/) · [Robots](https://www.capgemini.com/robots.txt) · [Capgeminis villkor](https://www.capgemini.com/terms-of-use/) · [API-värdens robots](https://cg-jobstream-api.azurewebsites.net/robots.txt) |

### Kommuner och externa listor

Kommunernas robotsfiler kontrollerades för de konfigurerade startsidorna.
Regional kartläggning i #19 utgår från dessa värdar och gör en separat
bedömning av destinationsvärdar när en kommun använder ett rekryteringssystem.
Villkor för löpande indexering och användning behöver fortfarande dokumenteras
per publicist.

| Område       | Robotsfiler på kommunernas värdar                                                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Skåne        | [Malmö](https://malmo.se/robots.txt), [Helsingborg](https://helsingborg.se/robots.txt), [Lund](https://lund.se/robots.txt), [Landskrona](https://www.landskrona.se/robots.txt)                                                     |
| Örebro län   | [Örebro](https://extra.orebro.se/robots.txt), [Hallsberg](https://www.hallsberg.se/robots.txt), [Askersund](https://www.askersund.se/robots.txt), [Kumla](https://www.kumla.se/robots.txt), [Laxå](https://www.laxa.se/robots.txt) |
| Östergötland | [Mjölby](https://www.mjolby.se/robots.txt), [Linköping](https://www.linkoping.se/robots.txt), [Norrköping](https://norrkoping.se/robots.txt)                                                                                       |

- **Kumla via Visma Recruit. Avstå från nuvarande listväg.** Visma har en
  generell spärr och ett uttryckligt undantag för detaljvägen
  `/External/OJCustomer3/AssignmentView.aspx`. Den konfigurerade listvägen
  `/External/OJCustomer3/AssignmentList.aspx` omfattas inte av undantaget.
  Utred en officiellt upplåten kanal. [Visma robots](https://recruit.visma.com/robots.txt) · [Konfiguration](../src/integrations/kommun/sites.ts)
- **Laxå via Varbi. Avvakta.** Den publika listan gav 200 och robotsfilen
  namnger ett antal blockerade robotar. Utred först ett dokumenterat
  RSS-alternativ och villkoren för vidareanvändning. [Lista](https://laxakommun.varbi.com/se/what:iframe/template:default/) · [Varbi robots](https://laxakommun.varbi.com/robots.txt)
- **Varbi RSS. Aktiverad 2026-12-06** för 15 kommuner och 9 regioner
  (beslut i appens arbetsflöde). Publikt RSS per arbetsgivare
  (`<kund>.varbi.com/what:rssfeed/`) med titel, text, datum och jobb-id.
  Ort, län, anställningsform och sista ansökningsdag läses från annonssidans
  faktaruta, bara för annonser som matchar profilens nyckelord. Kontaktpersoner
  i samma ruta läses inte. Robotsfilen spärrar bara namngivna robotar, inte
  `*`, och har ingen Content-Signal. Region Skåne svarade 403 och ingår inte.
  [Konfiguration](../src/integrations/varbi/employers.ts)
- **Fler kommuner och regioner utan Varbi. Aktiverade 2026-12-07** (#60):
  Kalmar, Luleå, Region Sörmland, Region Jönköpings län, Region Kronoberg och
  Region Gävleborg. Annonserna läses från jobbsidans HTML med kommunskrapan.
  Varje sajt har ett eget mönster för annonsernas adresser (`jobUrlPattern`),
  så att informationssidor inte räknas som annonser. Luleås Visma
  Recruit-annonser ligger som JSON i sidan (Sitevision) och läses därifrån,
  med sista ansökningsdag. robots.txt tillåter jobbsidorna och ingen har en
  Content-Signal. [Konfiguration](../src/integrations/kommun/sites.ts)
- **Utan fungerande kanal 2026-12-07** (provat: Varbi-flöde med troliga
  kundnamn, jobbsidans HTML): Region Uppsala, Region Västmanland, Region
  Dalarna, Region Västernorrland, Region Jämtland Härjedalen, Region
  Västerbotten, Region Örebro län, Region Skåne (403), Huddinge, Borås,
  Eskilstuna, Gävle, Södertälje, Växjö, Kristianstad, Järfälla, Östersund,
  Skellefteå och Varberg. Deras jobbsidor laddar annonserna med JavaScript.
  Täby använder en ReachMee-modul i Sitevision med data i ett annat format.
  De flesta av annonserna finns också i Platsbanken.

## Förslag till visnings- och lagringspolicy

- Visa jobbtitel, arbetsgivare, ort, matchningsgrad när den finns och
  originallänk. Lägg till källnamn eller annan attribution där källan kräver
  det. Hämta länk från en styrkt originalkälla. Utred villkoren för
  ompublicerade annonser som bara har en mellanhand som destination.
- Lagra bara fält som behövs för matchning, ursprung, deduplicering och
  avpublicering. Om text används till lokal matchning behövs en bedömning för
  det ändamålet. Spara hela texter, utdrag eller råsvar bara där det finns
  stöd för ändamålet och en definierad gallring. Om redan sparad text ska
  rensas behöver motsvarande råfält ingå.
- Skicka text till Gemini bara för en källa där det finns underlag för
  överföringen och för leverantörens behandling. Begränsa prompten till
  relevanta fält och undvik kontaktpersoner, e-post, telefon och
  ansökningsuppgifter. Googles villkor anger Paid Services för API-klienter
  som görs tillgängliga för användare i EES. En användares egen nyckel
  visar i sig varken tjänstenivå eller vilken behandling som är tillåten.
  [Gemini API-villkor](https://aistudio.google.com/docs/terms) · [IMY om uppgifts- och lagringsminimering](https://www.imy.se/verksamhet/dataskydd/det-har-galler-enligt-gdpr/grundlaggande-principer/)
- Visa fulltext bara där licens, avtal eller granskad rättslig bedömning
  medger just visning. Begränsa synliga AI-skäl till matchningsförklaringar
  och undvik textnära återgivning om återpubliceringsrätten är begränsad.

Begär juridisk bedömning om appen ska förlita sig på undantaget för text- och
datautvinning i stället för en tydlig licens. Prövningen omfattar bland annat
lovlig tillgång, rättighetsförbehåll, lagringstid och vad analysändamålet
kräver. Utred även databasrätten vid systematisk hämtning, tillämpliga
webbplatsvillkor, överföring till Gemini när texten har personuppgifter och
konflikter mellan maskinläsbara signaler och villkor. [Upphovsrättslagen, 15 a–c och 49 §§](https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/lag-1960729-om-upphovsratt-till-litterara-och_sfs-1960-729/) · [IMY om GDPR](https://www.imy.se/verksamhet/dataskydd/det-har-galler-enligt-gdpr/grundlaggande-principer/)

### Rättelse och avpublicering

1. Ta emot ärenden med originallänk eller källans annons-ID. Kontrollera
   mot publicisten och korrigera felaktiga fält samt uppdatera eller rensa
   matchningsresultat som bygger på de felaktiga uppgifterna.
2. Dölj avpublicerade annonser från aktiva resultat när källan anger
   borttagning, slutdatumet passerat eller en fullständig lyckad hämtning
   ger tillräckligt underlag för avpublicering. Behåll användarens
   ansökningshistorik med minsta motiverade metadata. Använd en spärr för
   samma annons-ID när ett bekräftat borttagningsärende annars skulle
   återskapas vid nästa synk.
3. Behandla HTTP-fel, halvfulla resultat och avbruten paginering som
   osäker hämtning. Registrera vilka publicister som lyckades. Dagens
   kommunsynk kan rensa olästa matchningar från hela källgruppen efter
   partiella fel, eftersom resultatet till den delade synken bara innehåller
   de träffar som kom fram. [Kommunklient](../src/integrations/kommun/client.ts) · [Rensning i delad synk](../src/integrations/shared/scraped-sync.ts)

## Teamtailor med konfiguration per sajt

Två RSS-sidor med `per_page=2` och `offset=0` respektive `offset=2`
gav 200 och två poster per sida för var och en av de nio värdarna.
Inga GUID upprepades mellan sidorna i stickprovet. Det UUID-formade
RSS-GUID:t skiljer sig från annonsens numeriska URL-ID. Samtliga nio
robotsfiler hade samma observerade regler för HittaJobbs väg och signalen
`search=yes, ai-train=no, ai-input=yes`. Det är underlag för bedömning av
indexering och AI-inmatning. Verifiera även publicistens villkor, lagring,
tredjepartsbehandling och återpublicering. [Teamtailors RSS-guide](https://support.teamtailor.com/en/articles/11171756-rss-feed-how-to-guide) · [Content Signals](https://contentsignals.org/)

| Publicist                     | Publik lista och teknisk RSS-åtkomst                                                                                                                                             | Rekommendation och risk                                                                                       |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Job Solution · befintlig      | [Jobb](https://jobsolutionsweden.teamtailor.com/jobs) · [RSS](https://jobsolutionsweden.teamtailor.com/jobs.rss) · [Robots](https://jobsolutionsweden.teamtailor.com/robots.txt) | Avvakta växling, hög risk för dagens textflöde. Kandidat för teknisk jämförelse.                              |
| Nexer Tech Talent · befintlig | [Jobb](https://techtalent.nexergroup.com/jobs) · [RSS](https://techtalent.nexergroup.com/jobs.rss) · [Robots](https://techtalent.nexergroup.com/robots.txt)                      | Avvakta växling, hög risk för dagens textflöde. Egen publicistpost för Tech Talent.                           |
| Ants · befintlig              | [Jobb](https://jobb.ants.se/jobs) · [RSS](https://jobb.ants.se/jobs.rss) · [Robots](https://jobb.ants.se/robots.txt)                                                             | Avvakta växling, hög risk för dagens textflöde. Kandidat för teknisk jämförelse på egen domän.                |
| Avaron · #17, #19             | [Jobb](https://jobs.avaron.se/jobs) · [RSS](https://jobs.avaron.se/jobs.rss) · [Robots](https://jobs.avaron.se/robots.txt)                                                       | Avvakta aktivering, medelhög risk för metadata. Tidig pilotkandidat med teknikinriktning.                     |
| Planima · #17, #19            | [Jobb](https://jobb.planima.se/jobs) · [RSS](https://jobb.planima.se/jobs.rss) · [Robots](https://jobb.planima.se/robots.txt)                                                    | Avvakta aktivering, medelhög risk för metadata. Kontrollera vilken täckning arbetsgivaren tillför.            |
| Zendr · #17, #19              | [Jobb](https://career.zendr.se/jobs) · [RSS](https://career.zendr.se/jobs.rss) · [Robots](https://career.zendr.se/robots.txt)                                                    | Avvakta aktivering, medelhög risk för metadata. Kontrollera omfattningen av relevanta teknikroller.           |
| Thalamus IT · #17, #19        | [Jobb](https://jobb.thalamusit.se/jobs) · [RSS](https://jobb.thalamusit.se/jobs.rss) · [Robots](https://jobb.thalamusit.se/robots.txt)                                           | Avvakta aktivering, medelhög risk för metadata. Tidig pilotkandidat, med rollfält i stickprovet.              |
| Amendo · #17, #19             | [Jobb](https://jobb.amendo.se/jobs) · [RSS](https://jobb.amendo.se/jobs.rss) · [Robots](https://jobb.amendo.se/robots.txt)                                                       | Avvakta aktivering, medelhög risk för metadata. Kontrollera tillskottet inom teknik jämfört med övriga yrken. |
| Castra · #17, #19             | [Jobb](https://karriar.castra.se/jobs) · [RSS](https://karriar.castra.se/jobs.rss) · [Robots](https://karriar.castra.se/robots.txt)                                              | Avvakta aktivering, medelhög risk för metadata. Tidig pilotkandidat med teknikinriktning.                     |

För alla sex nya sajter är kostnaden för tillägg låg när den gemensamma
adaptern finns och källans användning är dokumenterad. Föreslagen attribution
är publicist och originallänk. Villkor för automatisk insamling, tillsvidarelagring
av text, Gemini och återpublicering följs upp med varje publicist. I tabellen
avser risknivån den användning som uttryckligen anges.

| Metod   | Styrka och begränsning                                                                                                                                                                                                                                               |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RSS     | Förstahandsval. Teamtailor dokumenterar paginering och annonsfält. Titel, länk, publiceringsdatum, GUID, beskrivning och plats observerades. Avpublicering och fälttäckning behöver kontrolleras över tid.                                                           |
| JSON-LD | Kan ge exempelvis slutdatum och anställningstyp från enskilda annonser, där källan medger det. Förutsätter en väg till annonslänkarna och fler hämtningar.                                                                                                           |
| HTML    | Kan hitta länkar när strukturerade flöden saknas. Dagens kod läser högst fem listsidor och slutar vid en sida utan nya profilträffar. Det kan missa relevanta annonser längre fram. Kodens profilvisa hämtning ökar antalet anrop när sajter och profiler blir fler. |

Föreslagen sajtkonfiguration med exempelvärden för en ännu ej aktiverad källa.

```json
{
  "slug": "avaron",
  "name": "Avaron",
  "baseUrl": "https://jobs.avaron.se",
  "feedUrl": "https://jobs.avaron.se/jobs.rss",
  "method": "rss",
  "enabled": false,
  "usage": {
    "policyRef": "docs/jobbkallor.md",
    "metadata": false,
    "storeText": false,
    "sendToAi": false,
    "displayText": false,
    "attribution": "Avaron"
  }
}
```

En RSS-pilot bör hämta en uppsättning sidor per sajt och synkomgång,
validera vid mottagning och matcha normaliserade poster lokalt mot
sökprofilerna. Låt manuell och schemalagd synk använda samma källregistrering.
Registrera status och tidpunkt per sajt, begränsa samtidig hämtning och gör
eventuell fallback till JSON-LD eller HTML till ett uttryckligt källval.

Behåll befintlig koppling till `Job` och `JobMatch` vid metodbyte. Matcha RSS
mot befintliga jobb med verifierad originallänk eller sajtens numeriska
annons-ID i URL:en och registrera RSS-GUID som ett separat käll-ID om det
behövs. Det bevarar historik även när HTML-adapterns nyckel bygger på
värdnamn och hela sökvägssuffixet. Pilotproven bör omfatta paginering,
stabil identitet, saknade fält, tomma flöden, partiella fel och upprepad
synk av samma jobb. [Dagens identitet](../src/integrations/teamtailor/client.ts) · [Delad synk](../src/integrations/shared/scraped-sync.ts)

## Övriga källor i #17

Stickprov den 4 december 2026. Jobblistor, annonssidor och dokumenterade
flöden kontrollerades utan inloggning. För kandidater med beslutet
**avvakta** gäller samma underlag som för Teamtailor ovan. För den valda
kanalen behöver maskinell hämtning, lagring, Gemini, visning och eventuell
attribution bedömas separat innan en källa aktiveras. För ett
metadataflöde är föreslagen attribution alltid publicist och originallänk.

| Källa                         | Publik och teknisk åtkomst                                                                                                                                                                                                                         | Villkor, risk och rekommendation                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Academic Work · kunduppdrag   | Listan och en IT-annons gav 200. Publik HTML med annonskod i URL:en. Ingen `JobPosting` observerades på den provade annonsen.                                                                                                                      | **Avvakta, medelhög risk.** Robotsreglerna spärrar `/api/`. De publicerade villkoren gäller i huvudsak kandidatkontot. Fråga efter ett officiellt flöde för kunduppdrag eller bedöm en begränsad HTML-väg för metadata. [Jobb](https://www.academicwork.se/lediga-jobb) · [Robots](https://www.academicwork.se/robots.txt) · [Villkor](https://www.academicwork.se/om-oss/anvandarvillkor)                                                                                                                                                        |
| Academic Work · egna tjänster | Separat Teamtailor-flöde med 11 poster vid provet. Det innehåller tjänster hos Academic Work, som försäljning och intern rekrytering.                                                                                                              | **Avvakta, medelhög risk.** Lägg till som egen publicistkanal via Teamtailor om den bidrar med relevanta träffar och användningen kan styrkas. [Karriärsida](https://career.academicwork.se/) · [RSS](https://career.academicwork.se/jobs.rss) · [Robots](https://career.academicwork.se/robots.txt)                                                                                                                                                                                                                                              |
| Framtiden                     | Den publika karriärportalen gav 200 och identifierades som Zoho Recruit. Zoho dokumenterar ett kontospecifikt XML-flöde som arbetsgivaren kan dela med en godkänd jobbplattform. Det innehåller jobb från de senaste 30 dagarna.                   | **Avvakta, medelhög risk.** Prioritera XML via Framtiden. Robotsreglerna släpper fram jobbsektionen men åtkomst och återanvändning av XML behöver bekräftas. Kandidatpolicyn gäller ansökningar och personuppgifter. [Jobb](https://jobb.framtiden.com/jobs/Careers) · [Robots](https://jobb.framtiden.com/robots.txt) · [Kandidatpolicy](https://www.framtiden.com/integritetsskyddspolicy-kandidater/) · [Zoho XML](https://help.zoho.com/portal/en/kb/recruit/talent-sourcing/job-boards/request-new-job-board/articles/request-new-job-board) |
| Linden-IT                     | WP Job Manager. Jobblistan och RSS gav 200. RSS gav 10 poster som standard och 22 med `posts_per_page=50`. Flödet innehåller bland annat GUID, länk, plats, kategori och typ. Leverantören anger att poster utan jobbtyp utelämnas.                | **Avvakta aktivering, medelhög risk.** Hög prioritet som RSS-pilot vid bekräftade villkor. Läs metadata i flödet, jämför täckning mot listan och kontrollera om GUID är stabilt över tid. [Jobb](https://linden-it.se/jobb/) · [RSS](https://linden-it.se/?feed=job_feed) · [Robots](https://linden-it.se/robots.txt) · [WP Job Manager](https://wpjobmanager.com/document/advanced-usage/rss-feed-for-jobs/) · [Kontakt](https://linden-it.se/kontakt/)                                                                                          |
| Ada Digital                   | Publik WordPress-lista med IT-inriktning. Testad annons gav 200 med `JobPosting` i ett JSON-LD-diagram.                                                                                                                                            | **Avvakta, medelhög risk.** Tidig kandidat för JSON-LD med TNG om de upplåter användningen och saknar ett eget jobbflöde. Använd listan för länkar och den strukturerade datan för metadata. Integritetspolicyn handlar om personuppgifter. [Jobb](https://www.adadigital.se/lediga-it-jobb/) · [Robots](https://www.adadigital.se/robots.txt) · [Integritetspolicy](https://www.adadigital.se/integritetspolicy/)                                                                                                                                |
| TNG                           | Publik WordPress-lista med flera yrkesområden. Testad annons gav 200 med `JobPosting` i ett JSON-LD-diagram.                                                                                                                                       | **Avvakta, medelhög risk.** Samma tekniska kärna som Ada Digital. Börja från ordinarie listväg eftersom robotsreglerna spärrar vissa sökvägar. Jämför originallänkar och annonsidentitet innan flödena räknas separat. [Jobb](https://www.tng.se/lediga-jobb/) · [Robots](https://www.tng.se/robots.txt) · [Integritetspolicy](https://www.tng.se/integritetspolicy/)                                                                                                                                                                             |
| Wise                          | Publik WordPress-lista och Teamtailor-RSS på separat värd. RSS svarade 200 med skilda poster för `offset=0` och `offset=3`. WordPress exponerar även ett publikt jobb-API. Samma numeriska Teamtailor-ID finns på flera WordPress- och RSS-länkar. | **Avvakta aktivering, medelhög risk.** Hög prioritet via RSS. Behandla visade WordPress-poster som överlappande tills de har jämförts med RSS. WordPress-API:ets total är inte belägg för antalet aktiva annonser. [Jobb](https://www.wise.se/lediga-jobb/) · [RSS](https://jobs.wise.se/jobs.rss) · [REST](https://www.wise.se/wp-json/wp/v2/job) · [Robots](https://jobs.wise.se/robots.txt) · [Integritetspolicy](https://www.wise.se/integritetspolicy/)                                                                                      |
| Jobway                        | Publik WordPress-lista och IT-kategori. En provad annons innehöll `JobPosting` med titel, URL, datum och text. Annonslänken har ett numeriskt ID. Ponty förekommer som extern ansökningsväg på de publika sidorna.                                 | **Avvakta, medelhög risk.** Efterfråga dokumenterad partnerkanal. Vid godkänd JSON-LD-väg behövs ett sätt att fylla i plats och arbetsgivare eftersom de saknades i provets strukturerade post. [Jobb](https://jobway.se/lediga-jobb/) · [IT-jobb](https://jobway.se/lediga-jobb/it/) · [Robots](https://jobway.se/robots.txt) · [Integritetspolicy](https://jobway.se/integritetspolicy/)                                                                                                                                                        |
| OnePartnerGroup               | Publik HTML-lista och detaljsida med numeriskt annons-ID, titel, ort och ansökningsdag. Karriärsidan har RecMan-koppling. RecMans dokumenterade annons-API kräver nyckel.                                                                          | **Avvakta, medelhög risk.** Prioritera ett godkänt RecMan-flöde. Robotsreglerna spärrar URL:er med frågesträng för generella robotar. Bekräfta vilka portalposter och fält ett avtal skulle omfatta. [Jobb](https://www.onepartnergroup.se/lediga-jobb) · [Robots](https://www.onepartnergroup.se/robots.txt) · [Kandidatregistrering och villkor](https://www.onepartnergroup.se/registrera-profil) · [RecMan Job Posts](https://help.recman.io/hc/en-us/articles/38748479276178-API-Job-Posts)                                                  |
| Randstad                      | Publika listor för yrkesområden och annonser med UUID i URL:en. Ett prov på en IT-annons saknade `JobPosting` i JSON-LD.                                                                                                                           | **Avvakta, medelhög risk.** Sök officiell kanal först. Robotsreglerna begränsar bland annat vissa områdes- och sökvarianter. De funna svenska kandidatvillkoren avser kandidatkontot. En eventuell HTML-integration kräver egen listlogik och klarlagda villkor. [Jobb](https://www.randstad.se/jobb/) · [IT-jobb](https://www.randstad.se/jobb/s-it/) · [Robots](https://www.randstad.se/robots.txt) · [Kandidatvillkor](https://www.randstad.se/anvandarvillkor-for-kandidatkonto/)                                                             |
| Adecco                        | Den svenska jobbsidan gav 200 och exponerade varken annonslänkar eller `JobPosting` i det provade HTML-svaret. Ett dokumenterat jobbflöde för den svenska listan har ännu inte identifierats.                                                      | **Avvakta, hög risk för källspecifik insamling.** Be om ett dokumenterat svenskt flöde. Robotsfilen spärrar flera allmänna jobbrutter. Den svenska villkorssidan gav inget underlag för vidareanvändning av annonsdata. [Jobb](https://www.adecco.com/sv-se/lediga-jobb) · [Robots](https://www.adecco.com/robots.txt) · [Villkor](https://www.adecco.com/sv-se/anvandarvillkor)                                                                                                                                                                  |
| Sogeti                        | Publik karriärsida och befintligt CareerGrain-API, se dagens användning ovan.                                                                                                                                                                      | **Avvakta utökad användning, hög risk för dagens textflöde.** Återanvänd samma källbedömning som under #18. [Beslut i #9](https://github.com/knixan/jobbsamlaren/issues/9#issuecomment-7408447000)                                                                                                                                                                                                                                                                                                                                                |
| Capgemini                     | Publik karriärsida och befintligt CareerGrain-API, se dagens användning ovan.                                                                                                                                                                      | **Avvakta utökad användning, hög risk för dagens textflöde.** Återanvänd samma källbedömning som under #18. [Beslut i #9](https://github.com/knixan/jobbsamlaren/issues/9#issuecomment-7408447000)                                                                                                                                                                                                                                                                                                                                                |
| Proxify                       | Den publika sidan beskriver internationella distansuppdrag inom utveckling. Serverprovet fick HTTP 403. Något stabilt, officiellt flöde för vidareanvändning har inte identifierats.                                                               | **Avstå från direkt hämtning, hög risk.** En eventuell ny prövning gäller en uttryckligen upplåten metadata- eller partnerkanal. [Jobb](https://career.proxify.io/jobs) · [Robots](https://career.proxify.io/robots.txt) · [Integritetspolicy](https://career.proxify.io/privacy)                                                                                                                                                                                                                                                                 |
| Jobg8                         | Publik kandidatsida gav 200. Jobg8 dokumenterar XML-integration för anslutna aktörer och beskriver distribution som en kommersiell tjänst.                                                                                                         | **Avstå från kandidatsidan och avvakta partnerskap, hög risk utan avtal.** Kontrollera svensk täckning, attribution, priser, avpublicering och rätt till AI-bearbetning om partnerskap blir aktuellt. Samma post används för #9, #17 och #19. [Kandidatsida](https://jobs.jobg8.com/) · [Robots](https://jobs.jobg8.com/robots.txt) · [XML och partnerskap](https://www.jobg8.com/Faq.aspx?contentid=10874)                                                                                                                                       |

### Prioriterade implementationsförslag

1. **Teamtailor-RSS.** När en publicists användning kan styrkas, jämför
   befintlig HTML-synk för en befintlig sajt med RSS, och ta in högst två
   nya IT-sajter för att mäta relevanta tillägg. Börja med Avaron,
   Thalamus IT och Castra som kandidater. Wise kan använda samma adapter
   när täckning och överlapp har jämförts. Utvecklingskostnad medel för
   adapter och byte av metod, låg för ytterligare sajter.
2. **Linden-IT och WP Job Manager.** Genomför en separat RSS-pilot om
   tillåten användning styrks. Normalisera GUID, originallänk, titel,
   plats och datum i det gemensamma flödet. Mät täckning mot jobblistan.
   Utvecklingskostnad låg till medel.
3. **Ada Digital och TNG.** Efterfråga strukturerat flöde. Om JSON-LD är
   den bäst stödda vägen, återanvänd validering av `JobPosting` och
   kontrollera dubletter mellan varumärken och andra flöden. Jobway kan
   prövas med samma normalisering efter verifiering av kompletterande
   uppgifter. Utvecklingskostnad medel.
4. **Framtiden och OnePartnerGroup.** Prioritera Zoho XML och RecMan API
   när respektive publicist kan erbjuda dokumenterad tillgång. Bedöm
   portalavgränsning, gallring och villkor innan en adapter byggs.
   Utvecklingskostnad medel efter tillgång.

## JobAd Links och Platsbanken i #19

Första jämförelsen den 4 december 2026 använde samma sökord,
kommunkod enligt JobTechs taxonomi och publiceringsgräns
`2026-11-04T00:00:00` i båda API:erna. Alla träffar i de tre
sökningarna ryms på en sida per API. Relevant titel bedömdes med
rollspecifika nyckelord och närliggande svenska eller engelska
rolltitlar. API:ernas egna fritextalgoritmer kan skilja sig åt.

| Sökning                  | JobSearch träffar / relevanta titlar | JobAd Links träffar / relevanta titlar | Unika relevanta tillägg |
| ------------------------ | ------------------------------------ | -------------------------------------- | ----------------------- |
| Systemutvecklare · Malmö | 36 / 19                              | 4 / 1                                  | 0                       |
| Undersköterska · Örebro  | 12 / 11                              | 1 / 1                                  | 0                       |
| IT-tekniker · Linköping  | 8 / 4                                | 4 / 4                                  | 0                       |

Alla nio JobAd Links-träffar i provet pekade till Arbetsförmedlingen och
matchades via annonslänk eller Platsbanken-ID. **Avvakta integration** och
prova bredare sökprofiler och fler datum innan källans totala tillskott
bedöms. Mät då tillskott efter deduplicering, andel relevanta titlar och
vilka externa publicister som faktiskt nås. Behåll källa och originallänk
vid användning. Arbetsförmedlingens filkatalog innehåller samma JobAd
Links-datamängd i filformat. [JobAd Links](https://links.api.jobtechdev.se/) · [JobSearch](https://jobsearch.api.jobtechdev.se/) · [Filkatalog](https://data.arbetsformedlingen.se/annonser/jobtechlinks/index.html)

## Fortsatt kartläggning

- [Kartläggningen för #19](jobbkallor-kartlaggning.md) samlar övriga API:er,
  rekryteringssystem, RSS-flöden, rekryterare och arbetsgivare. För regionala
  källor gäller Skåne, Örebro län och Östergötland.
- Följ upp publicistvillkoren i #18. Förstahandsfrågan gäller HittaJobbs
  åtkomst till just metadata för lokal matchning och visning med länk.
  Bedöm textlagring och extern AI-bearbetning som egna användningar.
