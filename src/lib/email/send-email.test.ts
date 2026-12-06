import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  EmailNotConfiguredError,
  EmailSendError,
  sendEmail,
} from "@/lib/email/send-email";

const originalEnvironment = { ...process.env };
const meddelande = {
  to: "anna@exempel.se",
  subject: "Ämne",
  html: "<p>Hej</p>",
  text: "Hej",
};

describe("sendEmail via Resend", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
    process.env.RESEND_API_KEY = "re_hemlig_nyckel";
    delete process.env.EMAIL_FROM;
  });

  afterEach(() => {
    process.env = { ...originalEnvironment };
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    fetchMock.mockReset();
  });

  it("skickar till Resend med nyckel, avsändare och innehåll", async () => {
    fetchMock.mockResolvedValue(Response.json({ id: "mejl-1" }));

    await expect(sendEmail(meddelande)).resolves.toEqual({ id: "mejl-1" });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.method).toBe("POST");
    expect(init.headers.Authorization).toBe("Bearer re_hemlig_nyckel");
    expect(JSON.parse(init.body)).toEqual({
      from: "Jobbsamlaren <noreply@jobbsamlaren.se>",
      ...meddelande,
    });
  });

  it("vägrar skicka utan nyckel", async () => {
    delete process.env.RESEND_API_KEY;

    await expect(sendEmail(meddelande)).rejects.toBeInstanceOf(
      EmailNotConfiguredError,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("kastar ett generiskt fel utan nyckeln när Resend svarar med fel", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ message: "API key is invalid" }, { status: 401 }),
    );

    const error = await sendEmail(meddelande).catch((caught) => caught);

    expect(error).toBeInstanceOf(EmailSendError);
    expect(error.message).toBe("Mejlet kunde inte skickas.");
    expect(error.message).not.toContain("re_hemlig_nyckel");
  });

  it("kastar ett generiskt fel vid nätverksfel", async () => {
    fetchMock.mockRejectedValue(new Error("ECONNRESET"));

    await expect(sendEmail(meddelande)).rejects.toBeInstanceOf(EmailSendError);
  });

  it("kastar ett generiskt fel vid oväntat svar", async () => {
    fetchMock.mockResolvedValue(Response.json({ ok: true }));

    await expect(sendEmail(meddelande)).rejects.toBeInstanceOf(EmailSendError);
  });
});
