import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";

export type EmailContent = {
  subject: string;
  html: string;
  text: string;
};

export function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

type LayoutOptions = {
  name: string;
  intro: string;
  buttonLabel: string;
  url: string;
  outro: string;
};

function renderEmail({ name, intro, buttonLabel, url, outro }: LayoutOptions) {
  const safeName = escapeHtml(name);
  const safeUrl = escapeHtml(url);

  const html = `<!doctype html>
<html lang="sv">
  <body style="margin:0;padding:24px;background:#faf8f7;font-family:Arial,Helvetica,sans-serif;color:#1d1b2f;">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px;">
      <p style="margin:0 0 24px;font-size:20px;font-weight:bold;">jobb<span style="color:#7c3aed;">samlaren</span>.</p>
      <p style="margin:0 0 16px;">Hej ${safeName}!</p>
      <p style="margin:0 0 24px;line-height:1.6;">${escapeHtml(intro)}</p>
      <p style="margin:0 0 24px;">
        <a href="${safeUrl}" style="display:inline-block;background:#7c3aed;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:bold;">${escapeHtml(buttonLabel)}</a>
      </p>
      <p style="margin:0 0 16px;line-height:1.6;color:#5b5870;font-size:14px;">${escapeHtml(outro)}</p>
      <p style="margin:0;line-height:1.6;color:#5b5870;font-size:14px;">Fungerar inte knappen? Kopiera länken: <br><span style="word-break:break-all;">${safeUrl}</span></p>
      <hr style="border:none;border-top:1px solid #eee;margin:24px 0;">
      <p style="margin:0;color:#8a879a;font-size:12px;">Det här mejlet går inte att svara på. Frågor? Skriv till ${CONTACT_EMAIL}.</p>
    </div>
  </body>
</html>`;

  const text = [
    `Hej ${name}!`,
    "",
    intro,
    "",
    `${buttonLabel}: ${url}`,
    "",
    outro,
    "",
    `Det här mejlet går inte att svara på. Frågor? Skriv till ${CONTACT_EMAIL}.`,
  ].join("\n");

  return { html, text };
}

export function resetPasswordEmail(name: string, url: string): EmailContent {
  return {
    subject: `Återställ ditt lösenord – ${SITE_NAME}`,
    ...renderEmail({
      name,
      intro:
        "Vi har fått en begäran om att återställa lösenordet till ditt konto. Klicka på knappen för att välja ett nytt lösenord. Länken gäller i en timme.",
      buttonLabel: "Välj nytt lösenord",
      url,
      outro:
        "Har du inte bett om det här kan du strunta i mejlet. Ditt lösenord ändras inte.",
    }),
  };
}

export function deleteAccountEmail(name: string, url: string): EmailContent {
  return {
    subject: `Bekräfta att ditt konto ska raderas – ${SITE_NAME}`,
    ...renderEmail({
      name,
      intro:
        "Du har bett om att radera ditt konto. När du bekräftar tas kontot och all data bort permanent: sökprofiler, Om mig, jobbmatchningar, jobbsidor och Gemini-nyckel. Du behöver vara inloggad i samma webbläsare när du klickar. Länken gäller i 24 timmar.",
      buttonLabel: "Radera mitt konto",
      url,
      outro:
        "Har du inte bett om det här? Ignorera mejlet och byt gärna lösenord under Inställningar.",
    }),
  };
}

export function verifyEmailEmail(name: string, url: string): EmailContent {
  return {
    subject: `Bekräfta din e-postadress – ${SITE_NAME}`,
    ...renderEmail({
      name,
      intro:
        "Välkommen! Klicka på knappen för att bekräfta din e-postadress, så loggas du in. Länken gäller i 24 timmar.",
      buttonLabel: "Bekräfta e-post",
      url,
      outro:
        "Har du inte skapat ett konto? Då kan du strunta i mejlet. Kontot går inte att använda utan att länken öppnas.",
    }),
  };
}
