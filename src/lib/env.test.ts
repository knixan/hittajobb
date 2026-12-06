import { afterEach, describe, expect, it } from "vitest";

import {
  DEFAULT_GEMINI_MODEL,
  getCronSecret,
  getEncryptionEnv,
  getGeminiModel,
} from "@/lib/env";

const originalEnvironment = { ...process.env };

describe("miljövariabler", () => {
  afterEach(() => {
    process.env = { ...originalEnvironment };
  });

  it("räknar en tom CRON_SECRET som ej satt", () => {
    process.env.CRON_SECRET = "";
    expect(getCronSecret()).toBeNull();
  });

  it("vägrar en för kort CRON_SECRET", () => {
    process.env.CRON_SECRET = "kort";
    expect(getCronSecret()).toBeNull();
  });

  it("returnerar en giltig CRON_SECRET", () => {
    process.env.CRON_SECRET = "a".repeat(32);
    expect(getCronSecret()).toBe("a".repeat(32));
  });

  it("använder standardmodellen när GEMINI_MODEL saknas eller är tom", () => {
    delete process.env.GEMINI_MODEL;
    expect(getGeminiModel()).toBe(DEFAULT_GEMINI_MODEL);
    process.env.GEMINI_MODEL = "";
    expect(getGeminiModel()).toBe(DEFAULT_GEMINI_MODEL);
  });

  it("läser GEMINI_MODEL", () => {
    process.env.GEMINI_MODEL = "gemini-annan";
    expect(getGeminiModel()).toBe("gemini-annan");
  });

  it("godtar tomma variabler för föregående krypteringsnyckel", () => {
    process.env.GEMINI_ENCRYPTION_KEY = "bnljZWw=";
    process.env.GEMINI_ENCRYPTION_KEY_VERSION = "1";
    process.env.GEMINI_PREVIOUS_ENCRYPTION_KEY = "";
    process.env.GEMINI_PREVIOUS_ENCRYPTION_KEY_VERSION = "";

    expect(getEncryptionEnv()).toEqual({
      GEMINI_ENCRYPTION_KEY: "bnljZWw=",
      GEMINI_ENCRYPTION_KEY_VERSION: 1,
    });
  });

  it("returnerar null utan krypteringsnyckel", () => {
    delete process.env.GEMINI_ENCRYPTION_KEY;
    expect(getEncryptionEnv()).toBeNull();
  });
});
