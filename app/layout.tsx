import type { Metadata, Viewport } from "next";
import { Familjen_Grotesk, Sometype_Mono } from "next/font/google";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/site";
import "./globals.css";

const familjen = Familjen_Grotesk({
  variable: "--font-familjen",
  subsets: ["latin"],
});

const sometype = Sometype_Mono({
  variable: "--font-sometype",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: { default: SITE_TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  // Defaults for pages without their own. Canonical is set per page, never here, because
  // every page below would inherit it.
  openGraph: { type: "website", locale: "en_US", siteName: SITE_NAME },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#006b6e" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${familjen.variable} ${sometype.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
