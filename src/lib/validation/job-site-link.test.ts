import { describe, expect, it } from "vitest";

import {
  deleteJobSiteLinkSchema,
  jobSiteLinkSchema,
} from "@/lib/validation/job-site-link";

const indeedSearch =
  "https://se.indeed.com/jobs?q=fullstack+junior&l=%C3%96sterg%C3%B6tland&from=searchOnHP&vjk=d1576d13b88b66ea";

describe("Validering av egna jobbsidor", () => {
  it("accepterar en https-länk", () => {
    expect(
      jobSiteLinkSchema.safeParse({
        name: "LinkedIn",
        url: "https://www.linkedin.com/jobs/",
      }).success,
    ).toBe(true);
  });

  it("behåller en sparad Indeed-sökning med query oförändrad", () => {
    const result = jobSiteLinkSchema.parse({
      name: "Indeed fullstack junior",
      url: indeedSearch,
    });
    expect(result.url).toBe(indeedSearch);
  });

  it("accepterar http", () => {
    expect(
      jobSiteLinkSchema.safeParse({ name: "Gammal", url: "http://exempel.se" })
        .success,
    ).toBe(true);
  });

  it("trimmar namn och länk", () => {
    const result = jobSiteLinkSchema.parse({
      name: "  Rootr  ",
      url: "  https://tech.rootr.se/jobs  ",
    });
    expect(result).toEqual({
      name: "Rootr",
      url: "https://tech.rootr.se/jobs",
    });
  });

  it("avvisar tomt namn", () => {
    expect(
      jobSiteLinkSchema.safeParse({ name: "   ", url: indeedSearch }).success,
    ).toBe(false);
  });

  it("avvisar för långt namn", () => {
    expect(
      jobSiteLinkSchema.safeParse({ name: "a".repeat(61), url: indeedSearch })
        .success,
    ).toBe(false);
  });

  it("avvisar tom länk", () => {
    expect(jobSiteLinkSchema.safeParse({ name: "Tom", url: "" }).success).toBe(
      false,
    );
  });

  it.each([
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "ftp://exempel.se/jobb",
    "https://localhost",
    "indeed.com",
  ])("avvisar %s", (url) => {
    expect(jobSiteLinkSchema.safeParse({ name: "Farlig", url }).success).toBe(
      false,
    );
  });

  it("avvisar för lång länk", () => {
    expect(
      jobSiteLinkSchema.safeParse({
        name: "Lång",
        url: `https://exempel.se/${"a".repeat(2000)}`,
      }).success,
    ).toBe(false);
  });

  it("kräver id vid borttagning", () => {
    expect(deleteJobSiteLinkSchema.safeParse({ id: "" }).success).toBe(false);
    expect(deleteJobSiteLinkSchema.safeParse({ id: "abc" }).success).toBe(true);
  });
});
