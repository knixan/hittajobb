export type DialogueLine = {
  speaker: "advisor" | "participant";
  text: string;
};

type Dialogue = {
  title: string;
  scene?: "truckkortet" | "filmvisning" | "trettioAnsokningar";
  lines: Array<DialogueLine | { direction: string }>;
};

export const advisorDialogues: Dialogue[] = [
  {
    title: "Redan sökt",
    lines: [
      {
        speaker: "advisor",
        text: "Här är ett jobb du kan söka. På Platsbanken. Junior frontendutvecklare!",
      },
      {
        speaker: "participant",
        text: "Jag har sökt det. Jag kan också läsa annonser på Platsbanken.",
      },
    ],
  },
  {
    title: "Deltid eller extrajobb?",
    lines: [
      {
        speaker: "advisor",
        text: "Du sa ju att du kunde tänka dig deltid så länge! Här är ett jobb du kan söka. Barnvakt! Man ska hjälpa till med läxorna, spela gitarr – fast du spelar ju piano – och vara med på hockeyträningen.",
      },
      {
        speaker: "participant",
        text: "Deltid, inte extrajobb! Jag är inte pedagogisk och jag spelar piano, men jag har spelat hockey. Jobbet är tre mil bort och gäller en till två timmar i veckan. Jag får ut mindre i lön än tågbiljetten kostar tur och retur.",
      },
    ],
  },
  {
    title: "React möter Angular",
    lines: [
      {
        speaker: "advisor",
        text: "Jag har hittat en frontendtjänst som är perfekt för dig. Jag kan skicka länken.",
      },
      {
        speaker: "participant",
        text: "Jag har nog redan sökt alla frontendannonser som ligger ute just nu som är relevanta för mig.",
      },
      { direction: "Deltagaren får länken." },
      {
        speaker: "participant",
        text: "Den här annonsen ligger högst upp på Platsbanken. Jag har sett den men inte sökt, eftersom den kräver flera års erfarenhet och djup, dokumenterad erfarenhet av Angular. Alla projekt jag har byggt är i React.",
      },
    ],
  },
  {
    title: "Vad skulle hjälpa?",
    lines: [
      { speaker: "advisor", text: "Hur ska jag kunna hjälpa dig?" },
      {
        speaker: "participant",
        text: "Genom att inte ge mig annonser som jag själv kan läsa och söka. Jag vet hur man söker jobb. Om du kommer åt något som inte jag kan komma åt, då är det relevant för mig. Som ett inlägg på linkedin om en tjänst som inte är någon annons. Eller hitta kontakter.",
      },
    ],
  },
  {
    title: "En tårtbit",
    lines: [
      {
        speaker: "advisor",
        text: "Vi bjuder på tårta nästa vecka. Kommer du?",
      },
      {
        speaker: "participant",
        text: "Har ni bjudit in rekryterare och företag?",
      },
      { speaker: "advisor", text: "Nej." },
      {
        speaker: "participant",
        text: "Vad ger det mig då, mer än en tårtbit?",
      },
    ],
  },
  {
    title: "Truckkortet",
    scene: "truckkortet",
    lines: [
      {
        speaker: "advisor",
        text: "Åh, du har truckkort! Så fantastiskt! Då finns det jobb till dig!",
      },
      {
        speaker: "participant",
        text: "Jag har sagt flera gånger att jag har en skada, så jag kan inte längre köra truck. Därför utbildade jag mig till tekniker i två år med CSN lån",
      },
    ],
  },
  {
    title: "Filmen om Hassan",
    scene: "filmvisning",
    lines: [
      {
        speaker: "advisor",
        text: "I dag ska vi se en film om Hassan, som är skinnspecialist. Han har förlorat jobbet. På grund av språkbarriären får han jobb på ett ställe där man jobbar med skinka. Han är muslim och kan inte jobba med skinka.",
      },
      {
        speaker: "participant",
        text: "Hur ska den filmen leda till att jag hittar ett jobb?",
      },
    ],
  },
  {
    title: "Bara 50 procent",
    lines: [
      {
        speaker: "advisor",
        text: "Kan du tänka dig att jobba 50 procent?",
      },
      { speaker: "participant", text: "Ja, absolut." },
      {
        speaker: "advisor",
        text: "Bra, då kan vi gå på studiebesök på den här fabriken.",
      },
      {
        speaker: "participant",
        text: "Blir jag frisk av det? Jag har redan sagt att jag har en sjukdom som gör att jag inte kan jobba tungt med kroppen längre.",
      },
      {
        speaker: "advisor",
        text: "Ja, men jag tänkte eftersom det ”bara” var 50 procent.",
      },
    ],
  },
  {
    title: "Samma studiebesök igen",
    lines: [
      {
        speaker: "advisor",
        text: "Jag har en idé. Vi kanske kan gå på studiebesök på den här fabriken!",
      },
      {
        speaker: "participant",
        text: "Du pratade med mig om det för en månad sedan. Vad svarade jag dig då?",
      },
      {
        speaker: "advisor",
        text: "Eh, jaha? Att det var 50 procent?",
      },
      {
        speaker: "participant",
        text: "Nej, jag frågade om jag blir frisk av det. Jag jobbar gärna 110 procent med något som inte gör mig sjuk. Jag har gått hos dig ett halvår. Du borde veta det vid det här laget.",
      },
    ],
  },
  {
    title: "En ny utbildning?",
    lines: [
      {
        speaker: "advisor",
        text: "Jag tror inte att du kan få jobb som redovisningskonsult. AI kommer att ta de jobben. Jag skulle rekommendera att du utbildar dig till undersköterska.",
      },
      {
        speaker: "participant",
        text: "Jag avslutade min utbildning för två veckor sedan och har varit på två intervjuer den här veckan. Ska jag gå en ny utbildning med nya CSN-lån?",
      },
    ],
  },
  {
    title: "Trettio ansökningar",
    scene: "trettioAnsokningar",
    lines: [
      { speaker: "advisor", text: "Hur går det för dig?" },
      {
        speaker: "participant",
        text: "Jo, det går. Jag har sökt cirka 30 jobb den här månaden och haft två intervjuer.",
      },
      {
        speaker: "advisor",
        text: "Åh, så fantastiskt! På vilka företag?",
      },
      {
        direction:
          "Arbetsförmedlaren får hjärtan i ögonen vid tanken på en eventuell bonus om deltagaren hittar ett jobb, trots att deltagaren gör jobbet själv.",
      },
    ],
  },
];
