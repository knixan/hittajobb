/** Namngivna tecken som svenska sajter skriver ut, t.ex. Varbis "G&ouml;teborg". */
const NAMED_ENTITIES: Record<string, string> = {
  aring: "å",
  auml: "ä",
  ouml: "ö",
  Aring: "Å",
  Auml: "Ä",
  Ouml: "Ö",
  eacute: "é",
  Eacute: "É",
  uuml: "ü",
  Uuml: "Ü",
  oslash: "ø",
  Oslash: "Ø",
  aelig: "æ",
  AElig: "Æ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
};

/** Avkodar HTML-entiteter till klartext. */
export function decodeHtml(value: string) {
  return value
    .replace(
      /&([a-z]+);/gi,
      (entity, name: string) => NAMED_ENTITIES[name] ?? entity,
    )
    .replace(/&amp;/g, "&")
    .replace(/&quot;|&#34;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) =>
      String.fromCodePoint(Number.parseInt(code, 16)),
    )
    .replace(/&#(\d+);/g, (_, code: string) =>
      String.fromCodePoint(Number(code)),
    );
}

/** Tar bort HTML-taggar, avkodar entiteter och kollapsar whitespace. */
export function cleanHtml(value: string) {
  return decodeHtml(value.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}
