# Jobbsamlaren

En webbapp som samlar jobbannonser från flera källor och använder AI för att
matcha och rangordna dem mot användarens sökprofiler.

## Så använder du appen

1. **Lägg in din Gemini API-nyckel.** Gå till _Inställningar_ och klistra in en
   nyckel från [Google AI Studio](https://aistudio.google.com/apikey). Nyckeln
   behövs för allt som använder AI: CV-analys, AI-ranking och personliga brev.
   Den sparas krypterad och visas aldrig igen, bara de sista fyra tecknen.
2. **Fyll i Min profil** om du vill att appen ska skriva personliga brev åt dig.
   Det du skriver om dig själv används när brevet anpassas till en annons.
3. **Låt AI granska ditt CV.** Ladda upp ditt CV (PDF eller TXT) under
   _CV-analys_. Du får förslag på sökprofiler som du kan spara direkt. CV-filen
   sparas inte.
4. **Skapa sökprofiler.** Under _Sökprofiler_ kan du ha flera profiler, till
   exempel en för backend och en för support. Varje profil har roller,
   nyckelord, platser, arbetsformer och de jobbkällor den ska söka i.
5. **Hämta jobb.** Tryck på _Hämta jobb_ på en profil. Jobben hämtas bara när
   du trycker på knappen (eller när du skapar profilen).
6. **Gå igenom listan under _Jobb_.**
   - _AI-ranka_ ger jobbet en relevanspoäng och skäl utifrån din profil.
   - Markera jobben som _Läst_, _Intressant_ eller _Sökt_ allt eftersom.
   - _Personligt brev_ skriver ett brev anpassat till annonsen.
   - Stjärnmärk de jobb du vill spara.
7. **Rensa listan.** _Rensa listan_ tar bort alla jobb utan stjärna, även de
   du har markerat som sökta. Stjärnmärk därför de jobb du vill ha kvar innan
   du rensar. Med _Ta bort_ tar du bort ett enskilt jobb.

## Teknik

- Next.js 16 med App Router, React 19 och TypeScript
- Tailwind CSS 4 och shadcn/ui (Base UI)
- Zod för validering vid systemgränser
- PostgreSQL med Prisma 7
- Better Auth med e-post och lösenord
- Gemini via användarens egen krypterade API-nyckel (BYOK)

## Kom igång

Krav: Node.js 22 eller senare och en PostgreSQL-databas.

Kopiera `.env.example` till `.env` och fyll i databas- och auth-värden. Skapa
`GEMINI_ENCRYPTION_KEY` som en slumpmässig 32-byte-nyckel kodad med base64.

```bash
npm install
npm run db:migrate
npm run dev
```

Öppna [http://localhost:3000](http://localhost:3000).

## Kontroller

```bash
npm run check
npm run build
```

`npm run check` kör ESLint, TypeScript, Vitest och Prettiers formatkontroll.

Faller `npm run build` med `Cannot read properties of null (reading
'useContext')` när sidorna förrenderas, är något i `.next` inaktuellt. Stoppa
dev-servern, ta bort hela `.next` och bygg igen. Det räcker inte alltid att ta
bort `.next/cache/turbopack` (10 december 2026 föll bygget ändå, men gick
igenom med tom `.next`). Mappen innehåller bara byggutdata och cache.

## Gemini-nycklar och rotation

Användarnas Gemini-nycklar valideras server-side och lagras med AES-256-GCM.
Användar-id ingår som autentiserad metadata, vilket hindrar att krypterad data
flyttas mellan konton. Nyckeln exponeras aldrig till klienten efter lagring.

Vid rotation:

1. Flytta nuvarande nyckel och version till
   `GEMINI_PREVIOUS_ENCRYPTION_KEY` respektive
   `GEMINI_PREVIOUS_ENCRYPTION_KEY_VERSION`.
2. Sätt en ny `GEMINI_ENCRYPTION_KEY` och höj
   `GEMINI_ENCRYPTION_KEY_VERSION`.
3. Behåll föregående nyckel tills alla credentials har krypterats om med den
   nya versionen. Det sker av sig självt när en användare gör ett AI-anrop,
   eller när hen sparar nyckeln igen. Kontrollera att inga gamla återstår:
   `SELECT count(*) FROM gemini_credential WHERE "keyVersion" <> <ny version>;`
   Ta sedan bort föregående nyckel ur secret store. Nycklar som fortfarande har
   den gamla versionen blir oläsliga, och användaren får spara sin nyckel igen.

## Funktioner

- **Sökprofiler** – skapa profiler med roller, nyckelord, platser och arbetsformer
- **Jobbmatchning** – annonser hämtas med knappen _Hämta jobb_ och matchas mot profiler
- **AI-klassificering** – Gemini rankar matchningar med relevanspoäng, skäl,
  arbetsform, senioritet och teknikstack
- **CV-analys** – ladda upp CV (PDF/TXT) och få AI-förslag på sökprofiler
- **Hantera jobblista** – stjärnmärk favoriter, ta bort enskilda jobb eller rensa
  hela listan (stjärnmärkta skyddas)
- **Personlig profil & personligt brev** – spara information om dig själv och
  generera anpassade personliga brev riktade till specifika annonser

## Jobbkällor

Varje sökprofil väljer vilka källor den ska söka i. Appen hämtar annonser från
följande sidor och företag:

| Källa                     | Vad som hämtas                                                                | Hur                      |
| ------------------------- | ----------------------------------------------------------------------------- | ------------------------ |
| **Platsbanken**           | Arbetsförmedlingens annonser från hela Sverige                                | Öppet API (JobTech)      |
| **ITjobb.se**             | IT-jobb, sökta efter profilens kategori och plats                             | Scraper                  |
| **Teamtailor**            | Karriärsidorna hos 17 företag, mest konsult- och rekryteringsbolag (se nedan) | Scraper (HTML + JSON-LD) |
| **Sogeti / Capgemini**    | Lediga jobb hos Sogeti och Capgemini                                          | Careergrains jobb-API    |
| **Kommuner och regioner** | Lediga jobb hos 30 kommuner och 13 regioner (se nedan)                        | Scraper + Varbis RSS     |

Teamtailor-bolagen som ingår:

- **Konsult och rekrytering:** Job Solution, Nexer Tech Talent, Nexer Recruit,
  Ants, Amendo, Thalamus IT, Zendr, Planima, Avaron, Poolia, Skill, Uniflex,
  Jurek, Hero och Prevas
- **Andra arbetsgivare:** Oatly och Vardaga

Appen söker bara hos de här bolagen, inte på alla Teamtailor-sidor. En profil
som väljer Teamtailor får alla 17 – enskilda bolag går inte att välja.

Kommunerna och regionerna som ingår:

- **Kommunernas egna jobbsidor:** Malmö, Helsingborg, Lund, Landskrona,
  Linköping, Norrköping, Mjölby, Örebro, Hallsberg, Askersund, Kumla, Laxå,
  Uppsala, Kalmar och Luleå
- **Regionernas egna jobbsidor:** Region Sörmland, Region Jönköpings län,
  Region Kronoberg och Region Gävleborg
- **Kommuner via Varbi:** Stockholm, Göteborg, Jönköping, Västerås, Umeå,
  Halmstad, Karlstad, Sundsvall, Nacka, Botkyrka, Haninge, Kungsbacka, Solna,
  Trollhättan och Sollentuna
- **Regioner via Varbi:** Region Stockholm, Västra Götalandsregionen, Region
  Östergötland, Region Värmland, Region Kalmar län, Region Gotland, Region
  Blekinge, Region Halland och Region Norrbotten

Profilens ort avgör vilka som söks. En kommun söks när profilen anger kommunen
eller länet, en region när profilen anger länet eller en kommun i länet (t.ex.
Borås för Västra Götalandsregionen). Regionjobben filtreras sedan på annonsens
ort, så Borås ger inte jobb i Skövde. "Stockholm" räknas som hela Stockholms
län. Tabellen över län och kommuner finns i
`src/integrations/shared/counties.ts`.

Nya källor läggs till som en ny mapp i `src/integrations/`. Nya Teamtailor-företag
läggs till i `src/integrations/teamtailor/client.ts`, nya kommunsidor i
`src/integrations/kommun/sites.ts` och nya Varbi-kunder i
`src/integrations/varbi/employers.ts`.

## Schemalagda sökningar

Automatisk hämtning är avstängd: jobben hämtas bara med knappen _Hämta jobb_.
Routen `/api/cron/sync-jobs` finns kvar och hämtar jobb för upp till 50 aktiva
sökprofiler per anrop. Den är skyddad med `CRON_SECRET` (Bearer-token).

Efter synken städar routen (`src/data/cleanup.ts`), och loggar hur mycket som
togs bort:

- Borttagna jobb (_Ta bort_) raderas när annonsen gått ut eller inte setts hos
  källan på 30 dagar. Markeringen behövs bara så länge annonsen kan komma
  tillbaka.
- Annonser som ingen sökprofil har kvar raderas när de inte setts på 30 dagar.
- AI-anrop raderas efter 30 dagar. Loggen sparar bara vem och när, aldrig
  vilket jobb.

Jobb med status Läst, Intressant, Sökt eller Inte aktuellt rörs aldrig. Samma
städning körs när en admin klickar _Starta synk nu_ på /admin, så den går att
köra även när cron är avstängd.

Slå på hämtning en gång per dygn genom att skapa `vercel.json` och sätta
`CRON_SECRET` på Vercel. Gratisplanen (Hobby) tillåter högst en körning per
dygn; ett tätare schema stoppar driftsättningen.

```json
{ "crons": [{ "path": "/api/cron/sync-jobs", "schedule": "0 5 * * *" }] }
```

## Driftsättning på Vercel

**Miljövariabler** (Project Settings → Environment Variables):

| Variabel                       | Krävs      | Kommentar                                                                      |
| ------------------------------ | ---------- | ------------------------------------------------------------------------------ |
| `DATABASE_URL`                 | ja         | Neons adress med `-pooler`, används av appen                                   |
| `DIRECT_URL`                   | rekommend. | Samma adress utan `-pooler`, används bara för migreringar                      |
| `BETTER_AUTH_SECRET`           | ja         | Minst 32 slumpmässiga tecken                                                   |
| `BETTER_AUTH_URL`              | ja         | Den riktiga adressen, t.ex. `https://jobbsamlaren.se`                          |
| `GEMINI_ENCRYPTION_KEY`        | ja         | Base64-kodad 32-byte-nyckel. Utan den går nycklar inte att spara               |
| `GEMINI_MODEL`                 | nej        | Standard `gemini-3.5-flash`                                                    |
| `RESEND_API_KEY`, `EMAIL_FROM` | nej        | Slår på Glömt lösenord och mejlbekräftad radering                              |
| `CRON_SECRET`                  | nej        | Bara om automatisk hämtning slås på. Läses vid bygget: ny deploy efter ändring |

**Migreringar.** Vercel kör `npm run vercel-build`, som kör
`prisma migrate deploy` före `next build`, men bara när
`VERCEL_ENV=production`. Ett misslyckat migreringssteg stoppar bygget.
Förhandsversioner (preview) migrerar aldrig. Ge dem en egen Neon-gren som
`DATABASE_URL`, annars läser och skriver de i produktionsdatabasen.

**CI.** GitHub Actions (`.github/workflows/ci.yml`) kör `npm ci`,
`npx next typegen`, `npm run check` och `npm run build` vid varje push till
`main` och varje pull request, med platshållare i stället för riktiga
miljövariabler. Jobbet _Säkerhet_ validerar Prisma-schemat, kör `npm audit` och
letar efter hemligheter med gitleaks. CI når aldrig någon databas.

**Förhandsversioner (Preview) med testdatabas.** Görs i Vercel, inte i repot:

1. Koppla repot till Vercel (Git-integrationen). Varje push ger då en
   förhandsversion, och `main` blir produktion.
2. Skapa en egen Neon-gren för förhandsversionerna och sätt den som
   `DATABASE_URL` (och `DIRECT_URL`) för miljön **Preview**. Kör
   `prisma migrate deploy` mot grenen en gång för hand.
3. Ge Preview egna värden för `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` och
   `GEMINI_ENCRYPTION_KEY`, aldrig produktionens.
4. Prova första förhandsversionen för hand: startsidan och bilderna laddar, det
   går att logga in, och det går att skapa en sökprofil.

När Vercel är kopplat kör `.github/workflows/preview-smoke-test.yml`
röktestet (`scripts/smoke-test.mjs`) mot varje lyckad förhandsversion:
startsidan, bilderna, inloggning och registrering. Inloggning och att skapa en
sökprofil provas än så länge för hand. Är förhandsversionerna lösenordsskyddade
(Deployment Protection) läggs `VERCEL_AUTOMATION_BYPASS_SECRET` in som secret i
GitHub. Röktestet går också att köra lokalt:
`node scripts/smoke-test.mjs http://localhost:3000`.

**Gröna tester före produktion.** Jobbet på `main` kan starta Vercels bygge och
CI samtidigt. Med [Deployment Checks](https://vercel.com/docs/deployment-checks)
väntar Vercel med att släppa bygget till produktionsdomänen tills CI är grönt:
Project Settings → Deployment Checks → lägg till GitHub-kontrollen
**Kontroller och bygge** (och gärna **Säkerhet**).

**Admin.** /admin visar användare och jobbsynken och finns bara för rollen
`admin`. Den första adminen sätts direkt i databasen (Neons SQL Editor), efter
att kontot har registrerats:

```sql
UPDATE "user" SET role = 'admin' WHERE email = 'din@adress.se';
```

Skriv rollen exakt `admin`, med små bokstäver och utan mellanslag. better-auth
godtar inget annat, och appen tolkar rollen likadant: med `Admin` ger /admin 404. Rollen läses vid varje sidvisning, så ingen ny inloggning behövs. Fler
admins görs sedan med knappen på /admin.

**Säkerhetsheaders** sätts för alla sidor i `next.config.ts`
(`src/lib/security/headers.ts`).

**Prova efter första driftsättningen:** registrering, skapa sökprofil och hämta
jobb, AI-ranka, personligt brev, CV-analys, ladda ner mina data och radera
konto. Med Resend: verifiera domänen i `EMAIL_FROM` och prova Glömt lösenord.

## CV-analys

Ladda upp ett CV (PDF/TXT) under /cv. Gemini analyserar texten och föreslår
sökprofiler baserat på roller, kompetenser och erfarenhet. Inga profiler
aktiveras utan godkännande. Filen sparas inte.

## Projektstruktur

- `src/app` – routes, layouts och route handlers
- `src/components/ui` – shadcn-komponenter som ägs av projektet
- `src/lib` – delad domän- och infrastrukturkod
- `src/integrations` – jobbkällor (Platsbanken, ITjobb.se, Teamtailor,
  Sogeti/Capgemini och kommuner)
- `src/services/ai` – AI-tjänster (klassificering, CV-analys, personligt brev)
- `src/data` – dataåtkomst (Gemini-credentials)

Arbetet planeras i [GitHub-projektet](https://github.com/users/knixan/projects/29).
