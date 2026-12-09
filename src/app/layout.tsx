import type { Metadata } from "next";
import { Geist_Mono, Inter, Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";

import { SITE_NAME, SITE_URL } from "@/lib/site";

import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const title = "Jobbsamlaren – samla och följ upp relevanta jobb";
const description =
  "Jobbsamlaren samlar jobb från Platsbanken, ITjobb.se, företag och kommuner på ett ställe. Skapa sökprofiler, ranka jobben med AI och följ upp dina ansökningar – gratis.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: title,
    template: "%s | Jobbsamlaren",
  },
  description,
  keywords: [
    "jobbsökning",
    "lediga jobb",
    "Platsbanken",
    "jobbannonser",
    "sökprofil",
    "CV-analys",
  ],
  // Canonical sätts per sida; en här skulle ärvas av alla sidor.
  openGraph: {
    type: "website",
    locale: "sv_SE",
    siteName: SITE_NAME,
    url: "/",
    title,
    description,
  },
  twitter: { card: "summary_large_image", title, description },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="sv"
      suppressHydrationWarning
      className={`${inter.variable} ${plusJakartaSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Script id="theme-init" strategy="beforeInteractive">
          {`try{var theme=localStorage.getItem("theme");if(theme==="dark"||(!theme&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch{}`}
        </Script>
      </body>
    </html>
  );
}
