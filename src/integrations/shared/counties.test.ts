import { describe, expect, it } from "vitest";

import {
  COUNTIES,
  countiesForPlace,
  namesCounty,
} from "@/integrations/shared/counties";

describe("län och kommuner", () => {
  it("har Sveriges 21 län och 290 kommuner, var och en en gång", () => {
    const municipalities = COUNTIES.flatMap((county) => county.municipalities);
    expect(COUNTIES).toHaveLength(21);
    expect(municipalities).toHaveLength(290);
    expect(new Set(municipalities).size).toBe(290);
  });

  it("hittar länet för en kommun", () => {
    expect(countiesForPlace("Borås")).toEqual(["Västra Götalands län"]);
    expect(countiesForPlace("kiruna")).toEqual(["Norrbottens län"]);
    expect(countiesForPlace("Upplands Väsby")).toEqual(["Stockholms län"]);
  });

  it("hittar länet från länets namn i flera former", () => {
    for (const place of [
      "Västra Götaland",
      "Västra Götalands län",
      "vastra gotaland",
    ]) {
      expect(countiesForPlace(place)).toEqual(["Västra Götalands län"]);
    }
    expect(countiesForPlace("Skåne")).toEqual(["Skåne län"]);
    expect(countiesForPlace("Sörmland")).toEqual(["Södermanlands län"]);
  });

  it("ger inget län för en okänd ort", () => {
    expect(countiesForPlace("Oslo")).toEqual([]);
    expect(countiesForPlace("")).toEqual([]);
  });

  it("skiljer på länets namn och en kommun i länet", () => {
    expect(namesCounty("Västra Götaland", "Västra Götalands län")).toBe(true);
    expect(namesCounty("Borås", "Västra Götalands län")).toBe(false);
    // Stockholm är både kommun och län och räknas som hela länet.
    expect(namesCounty("Stockholm", "Stockholms län")).toBe(true);
  });
});
