import { afterEach, describe, expect, it } from "vitest";

import {
  DEFAULT_EMAIL_FROM,
  DEFAULT_GEMINI_MODEL,
  getCronSecret,
  getEmailEnv,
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

  it("har gemini-3.5-flash som standardmodell", () => {
    delete process.env.GEMINI_MODEL;
    expect(getGeminiModel()).toBe("gemini-3.5-flash");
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

  it("räknar e-post som av utan Resend-nyckel", () => {
    delete process.env.RESEND_API_KEY;
    expect(getEmailEnv()).toBeNull();
  });

  it("räknar en tom Resend-nyckel som ej satt", () => {
    process.env.RESEND_API_KEY = "";
    expect(getEmailEnv()).toBeNull();
  });

  it("använder standardavsändaren när EMAIL_FROM är tom", () => {
    process.env.RESEND_API_KEY = "re_nyckel";
    process.env.EMAIL_FROM = "";
    expect(getEmailEnv()).toEqual({
      RESEND_API_KEY: "re_nyckel",
      EMAIL_FROM: DEFAULT_EMAIL_FROM,
    });
  });

  it("använder en egen avsändare", () => {
    process.env.RESEND_API_KEY = "re_nyckel";
    process.env.EMAIL_FROM = "Test <test@jobbsamlaren.se>";
    expect(getEmailEnv()?.EMAIL_FROM).toBe("Test <test@jobbsamlaren.se>");
  });
});
