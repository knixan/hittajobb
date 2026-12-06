import { describe, expect, it } from "vitest";

import { termMatches } from "@/integrations/shared/term-matching";

describe("termMatches", () => {
  it.each([
    ["Frontendutvecklare", "Frontend Developer"],
    ["Frontendutvecklare", "Senior Frontend Engineer, Stockholm"],
    ["Frontendutvecklare", "Erfaren frontend-utvecklare"],
    ["Frontend Developer", "Frontendutvecklare till Nexer"],
    ["Systemutvecklare", "Systems Developer .NET"],
    ["Projektledare", "Project Manager IT"],
    ["Testare", "QA Engineer"],
    ["Mjukvaruingenjör", "Software Engineer"],
    ["React", "React-utvecklare"],
    ["Javautvecklare", "Java Developer"],
    ["Undersköterska", "Undersköterskor till Vaksala norra hemtjänst"],
    ["Sjuksköterska", "Sjuksköterskor till Västergården och Tunåsen"],
    ["Barnmorska", "Barnmorskan sökes"],
  ])("%s hittar %s", (term, text) => {
    expect(termMatches(term, text)).toBe(true);
  });

  it.each([
    ["Frontendutvecklare", "Backend Developer"],
    ["Frontendutvecklare", "Frontend-designer"],
    ["Projektledare", "Project coordinator"],
    ["Testare", "Qatar Airways kundtjänst"],
    ["", "Vad som helst"],
  ])("%s hittar inte %s", (term, text) => {
    expect(termMatches(term, text)).toBe(false);
  });
});
