import { cn } from "@/lib/utils";

type Speaker = "advisor" | "me";

type Line = { speaker: Speaker; text: string };

const speakerName: Record<Speaker, string> = {
  advisor: "Arbetsförmedlaren",
  me: "Jag",
};

const dialogues: Line[][] = [
  [
    {
      speaker: "advisor",
      text: "Här är ett jobb på Platsbanken du kan söka!",
    },
    {
      speaker: "me",
      text: "Jobbet ligger ute på Platsbanken. Jag kan också se det jobbet! Jag har redan sökt det!",
    },
  ],
  [
    {
      speaker: "advisor",
      text: "Här är perfekt för dig! BARNVAKT! Det kan du söka.",
    },
    {
      speaker: "me",
      text: "Också det en tjänst på Platsbanken som jag också kan se! Det är 3 mil bort, 1–2 timmar i veckan. Jag får ut mindre i lön än vad biljetten kostar fram och tillbaka. Jag har inte sökt det och kommer inte att söka det!",
    },
  ],
  [
    {
      speaker: "advisor",
      text: "Här är en perfekt tjänst för dig! Frontend, den kan du söka!",
    },
    {
      speaker: "me",
      text: "Tog du annonsen som låg högst upp på Platsbanken när man söker på frontend, för att fylla ut ditt jobb? Det står djup, dokumenterad erfarenhet av Angular. Jag har gjort nästan alla mina projekt i React. Det hade du kunnat se om du kollat mitt CV och min profil.",
    },
  ],
  [
    { speaker: "advisor", text: "Vi bjuder på tårta, kan du komma?" },
    { speaker: "me", text: "Har ni bjudit in arbetsgivare och rekryterare?" },
    { speaker: "advisor", text: "Nej!" },
    { speaker: "me", text: "Okej, vad ger det mig då mer än en tårtbit?" },
  ],
  [
    {
      speaker: "advisor",
      text: "Här, perfekt! Du har truckkort. Vi kan gå på studiebesök!",
    },
    {
      speaker: "me",
      text: "Du har redan visat mig den tjänsten för en månad sedan. Vad svarade jag då?",
    },
    { speaker: "advisor", text: "Har jag? Ja, okej, att det bara var 50 %?" },
    {
      speaker: "me",
      text: "Jag svarade: ”Blir jag frisk av det?” Jag har påtalat flera gånger att jag inte längre kan jobba tungt på grund av min sjukdom. Jag jobbar mer än gärna 110 % med något som jag inte blir sjuk av!",
    },
  ],
  [
    {
      speaker: "advisor",
      text: "Vi ska i dag kolla på en film om Hassan, som är skinnspecialist men hamnade på ett ställe där han fick jobba med SKINKA, för att språkförståelsen inte fanns. Han är muslim och kan inte jobba med skinka.",
    },
    { speaker: "me", text: "Hur ska den filmen leda till jobb för mig?" },
  ],
  [
    {
      speaker: "advisor",
      text: "Du kommer inte kunna jobba som ekonomikonsult. AI kommer ta de jobben. Du får utbilda dig till undersköterska.",
    },
    {
      speaker: "me",
      text: "Ska jag ta två år till av studielån från CSN för det? Det är orimligt!",
    },
  ],
];

export function AdvisorDialogues() {
  return (
    <section aria-labelledby="dialogues-title" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-purple">
          Samtal ur verkligheten
        </p>
        <h2
          id="dialogues-title"
          className="font-heading text-3xl font-bold tracking-tight sm:text-4xl"
        >
          Låt inte inkompetenta arbetsförmedlare trycka ner dig!
        </h2>
      </div>
      <div className="columns-1 gap-5 md:columns-2">
        {dialogues.map((lines, index) => (
          <ol
            key={index}
            className="mb-5 flex break-inside-avoid flex-col gap-3 rounded-[1.75rem] border border-border/70 bg-white/70 p-5 shadow-[0_20px_50px_-40px_rgba(70,36,125,0.45)]"
          >
            {lines.map((line, lineIndex) => (
              <li
                key={lineIndex}
                className={cn(
                  "flex max-w-[85%] flex-col gap-1",
                  line.speaker === "me" ? "self-end items-end" : "self-start",
                )}
              >
                <span className="px-1 text-xs font-medium text-muted-foreground">
                  {speakerName[line.speaker]}
                </span>
                <p
                  className={cn(
                    "rounded-[1.25rem] px-4 py-2.5 text-sm leading-6",
                    line.speaker === "me"
                      ? "rounded-br-sm bg-brand-purple text-white"
                      : "rounded-bl-sm border border-brand-purple/15 bg-white text-foreground",
                  )}
                >
                  {line.text}
                </p>
              </li>
            ))}
          </ol>
        ))}
      </div>
    </section>
  );
}
