import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { CookieConsent } from "@/frontend/components/CookieConsent";
import { Enhancements } from "@/frontend/components/Enhancements";
import { Footer } from "@/frontend/components/Footer";
import { Header } from "@/frontend/components/Header";
import { StickyCta } from "@/frontend/components/StickyCta";
import { JsonLd } from "@/frontend/components/JsonLd";
import { organizationSchema } from "@/shared/schema";
import { siteUrl } from "@/shared/cms";
import { tradingStatus } from "@/shared/launch";
import { TURNSTILE_META, turnstileSiteKey } from "@/shared/forms/turnstile";

/** Every page is regenerated at least once a day, so date-dependent wording (launch day, closing dates) stays true without a deploy. */
export const revalidate = 86400;

export const generateMetadata = (): Metadata => ({
  metadataBase: new URL(siteUrl()),
  title: { default: "Nseya Group Construction", template: "%s | Nseya Group" },
  description: `Birmingham construction group: Nseya Consultancy, ETABLIX site services and Nseya Construction. ${tradingStatus()}.`,
  openGraph: { siteName: "Nseya Group Construction", locale: "en_GB", type: "website" },
  // Public Turnstile site key for the browser (see src/shared/forms/turnstile.ts).
  ...(turnstileSiteKey() ? { other: { [TURNSTILE_META]: turnstileSiteKey() } } : {}),
  twitter: { card: "summary_large_image" },
});

export const viewport: Viewport = { themeColor: "#0e2a3b", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB">
      <body data-company="group">
        <a className="skip-link" href="#main">Skip to content</a>
        <Header />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <Footer />
        <StickyCta />
        <CookieConsent />
        <Enhancements />
        <JsonLd data={organizationSchema()} />
      </body>
    </html>
  );
}
