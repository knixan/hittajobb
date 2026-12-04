# Hitta jobb

En webbapp som samlar jobbannonser från flera källor och använder AI för att
matcha och rangordna dem mot användarens sökprofiler.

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
3. Behåll föregående nyckel tills alla credentials har sparats om med den nya
   versionen. Ta sedan bort föregående nyckel ur secret store.

## Funktioner

- **Sökprofiler** – skapa profiler med roller, nyckelord, platser och arbetsformer
- **Jobbmatchning** – annonser hämtas automatiskt och matchas mot profiler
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

| Källa                   | Vad som hämtas                                                     | Hur                      |
| ----------------------- | ------------------------------------------------------------------ | ------------------------ |
| **Platsbanken**         | Arbetsförmedlingens annonser från hela Sverige                     | Öppet API (JobTech)      |
| **ITjobb.se**           | IT-jobb, sökta efter profilens kategori och plats                  | Scraper                  |
| **Vakanser.se**         | Annonser sökta efter taggar från profilens nyckelord               | Scraper                  |
| **Teamtailor**          | Karriärsidorna hos Job Solution Sweden, Nexer Tech Talent och Ants | Scraper (HTML + JSON-LD) |
| **Sogeti / Capgemini**  | Lediga jobb hos Sogeti och Capgemini                               | Careergrains jobb-API    |
| **Kommunala jobbsidor** | Lediga jobb hos tolv kommuner (se nedan)                           | Scraper                  |

Kommunerna som ingår:

- **Skåne:** Malmö stad, Helsingborgs stad, Lunds kommun, Landskrona stad
- **Östergötland:** Linköpings kommun, Norrköpings kommun, Mjölby kommun
- **Örebro län:** Örebro kommun, Hallsbergs kommun, Askersunds kommun, Kumla
  kommun, Laxå kommun

Nya källor läggs till som en ny mapp i `src/integrations/`. Nya Teamtailor-företag
läggs till i `src/integrations/teamtailor/client.ts` och nya kommuner i
`src/integrations/kommun/sites.ts`.

## Schemalagda sökningar

Aktiva sökprofiler synkas automatiskt var 6:e timme via `/api/cron/sync-jobs`.
Skyddat med `CRON_SECRET` (Bearer-token). Vercel Cron konfigurerat i
`vercel.json`.

## CV-analys

Ladda upp ett CV (PDF/TXT) under /cv. Gemini analyserar texten och föreslår
sökprofiler baserat på roller, kompetenser och erfarenhet. Inga profiler
aktiveras utan godkännande. Filen sparas inte.

## Projektstruktur

- `src/app` – routes, layouts och route handlers
- `src/components/ui` – shadcn-komponenter som ägs av projektet
- `src/lib` – delad domän- och infrastrukturkod
- `src/integrations` – jobbkällor (Platsbanken, ITjobb.se, Vakanser.se,
  Teamtailor, Sogeti/Capgemini och kommuner)
- `src/services/ai` – AI-tjänster (klassificering, CV-analys, personligt brev)
- `src/data` – dataåtkomst (Gemini-credentials)

Arbetet planeras i [GitHub-projektet](https://github.com/users/knixan/projects/29).
