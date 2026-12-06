import "server-only";

import { z } from "zod";

import { getEmailEnv } from "@/lib/env";

const RESEND_EMAILS_URL = "https://api.resend.com/emails";

export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

const resendResponseSchema = z.object({ id: z.string().min(1) });

export class EmailNotConfiguredError extends Error {}
export class EmailSendError extends Error {}

/**
 * Skickar ett mejl via Resends REST-API. Kastar ett generiskt svenskt fel;
 * Resends svar och nyckeln når aldrig klienten.
 */
export async function sendEmail(message: EmailMessage): Promise<{
  id: string;
}> {
  const env = getEmailEnv();

  if (!env) {
    throw new EmailNotConfiguredError("E-post är inte konfigurerad.");
  }

  let response: Response;

  try {
    response = await fetch(RESEND_EMAILS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: message.to,
        subject: message.subject,
        html: message.html,
        text: message.text,
      }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    console.error("Resend: anropet misslyckades (nätverk eller timeout).");
    throw new EmailSendError("Mejlet kunde inte skickas.");
  }

  if (!response.ok) {
    console.error(`Resend: svarade med status ${response.status}.`);
    throw new EmailSendError("Mejlet kunde inte skickas.");
  }

  const parsed = resendResponseSchema.safeParse(
    await response.json().catch(() => null),
  );

  if (!parsed.success) {
    console.error("Resend: oväntat svar.");
    throw new EmailSendError("Mejlet kunde inte skickas.");
  }

  return parsed.data;
}
